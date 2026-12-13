import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
} from 'react'
import { ChevronLeft, ChevronRight, Loader2, X } from 'lucide-react'
import { AnimatePresence, motion, type Variants } from 'motion/react'
import { Dialog as DialogPrimitive } from 'radix-ui'

import {
  formatPokemonName,
  formatPokemonNumber,
  PokemonProfileSkeleton,
  PokemonProfileView,
  type Pokemon,
} from '@/entities/pokemon'
import {
  Button,
  Dialog,
  DialogClose,
  DialogDescription,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  ErrorMessage,
} from '@/shared/ui'

import { prefetchPokemonProfile, usePokemonProfile } from '../model/usePokemonProfile'
import { useSelectedPokemon } from '../model/useSelectedPokemon'

interface PokemonDetailsDialogProps {
  /** The cards on screen, in order: Previous and Next move through them. */
  items: Pokemon[]
  /** More cards can be loaded after `items`. */
  hasMore: boolean
  isLoadingMore: boolean
  /** Why the last load of more cards failed; the grid that shows it is under the dialog. */
  loadMoreError: string | null
  /** Loads the next cards, as the "Load more" button under the grid does; false if it did not start. */
  onLoadMore: () => boolean
}

/** The details of the Pokémon in `?pokemon=`, in a dialog over the catalog. */
export function PokemonDetailsDialog({
  items,
  hasMore,
  isLoadingMore,
  loadMoreError,
  onLoadMore,
}: PokemonDetailsDialogProps) {
  const { selectedId, select, close } = useSelectedPokemon()
  const isOpen = selectedId !== null

  // Radix returns focus only to a DialogTrigger, and the cards are not one. Remember what had
  // focus when the dialog opened; a layout effect runs before Radix moves focus into it.
  const returnFocusRef = useRef<HTMLElement | null>(null)
  useLayoutEffect(() => {
    if (isOpen) {
      returnFocusRef.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null
    }
  }, [isOpen])

  // The arrow keys must work wherever focus is in the dialog, including the dialog container
  // itself (after a click on its content). The body owns the logic, so it lends its handler.
  const keyHandlerRef = useRef<((event: KeyboardEvent) => void) | null>(null)

  function restoreFocus(event: Event) {
    event.preventDefault()
    const target = returnFocusRef.current
    if (target?.isConnected) target.focus()
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && close()}>
      <AnimatePresence>
        {isOpen && (
          // forceMount hands the unmounting to AnimatePresence, so the exit can play.
          <DialogPortal forceMount>
            <DialogOverlay
              asChild
              forceMount
              // Motion animates the overlay; switch off the tw-animate-css keyframes.
              className="bg-black/55 backdrop-blur-[2px] data-[state=closed]:animate-none data-[state=open]:animate-none"
            >
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2, ease: 'easeOut' }}
              />
            </DialogOverlay>
            <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
              <DialogPrimitive.Content asChild forceMount onCloseAutoFocus={restoreFocus}>
                <motion.div
                  initial={{ opacity: 0, scale: 0.96, y: 12 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.97, y: 8 }}
                  transition={{ duration: 0.22, ease: 'easeOut' }}
                  data-testid="pokemon-details"
                  onKeyDown={(event) => keyHandlerRef.current?.(event)}
                  // A fixed height for every Pokémon and state: switching and loading never resize it.
                  className="pointer-events-auto relative flex h-full max-h-[42rem] w-full max-w-3xl flex-col rounded-2xl border border-border/60 bg-card p-5 text-card-foreground shadow-card-hover outline-none sm:p-6"
                >
                  <DialogBody
                    id={selectedId}
                    items={items}
                    hasMore={hasMore}
                    isLoadingMore={isLoadingMore}
                    loadMoreError={loadMoreError}
                    onLoadMore={onLoadMore}
                    onSelect={select}
                    keyHandlerRef={keyHandlerRef}
                  />
                </motion.div>
              </DialogPrimitive.Content>
            </div>
          </DialogPortal>
        )}
      </AnimatePresence>
    </Dialog>
  )
}

/** Looks like a disabled button, but stays focusable. */
const NAV_BUTTON = 'aria-disabled:pointer-events-none aria-disabled:opacity-50'

/** -1: moved to Previous, 1: moved to Next. The new Pokémon slides in from that side. */
type Direction = -1 | 1

const SLIDE: Variants = {
  enter: (direction: Direction) => ({ opacity: 0, x: direction * 32 }),
  center: { opacity: 1, x: 0 },
  exit: (direction: Direction) => ({ opacity: 0, x: direction * -32 }),
}

interface DialogBodyProps {
  id: number
  items: Pokemon[]
  hasMore: boolean
  isLoadingMore: boolean
  loadMoreError: string | null
  onLoadMore: () => boolean
  onSelect: (id: number) => void
  /** Receives the arrow-key handler, which the dialog container calls. */
  keyHandlerRef: RefObject<((event: KeyboardEvent) => void) | null>
}

function DialogBody({
  id,
  items,
  hasMore,
  isLoadingMore,
  loadMoreError,
  onLoadMore,
  onSelect,
  keyHandlerRef,
}: DialogBodyProps) {
  const { status, profile, error, isNotFound, retry } = usePokemonProfile(id)
  const [direction, setDirection] = useState<Direction>(1)

  const index = items.findIndex((pokemon) => pokemon.id === id)
  const previous = index > 0 ? items[index - 1] : undefined
  const next = index >= 0 ? items[index + 1] : undefined
  // On the last loaded card, Next loads more cards first, then moves on.
  const canLoadNext = index >= 0 && !next && hasMore

  // The Pokémon whose Next is waiting for more cards, and whether that load has started.
  const [waitingFrom, setWaitingFrom] = useState<number | null>(null)
  const loadStartedRef = useRef(false)
  const isWaiting = waitingFrom === id

  useEffect(() => {
    if (!isWaiting) {
      // The user moved to another Pokémon: that Next is no longer wanted.
      if (waitingFrom !== null) setWaitingFrom(null)
      return
    }
    if (next) {
      setWaitingFrom(null)
      setDirection(1)
      onSelect(next.id)
    } else if (isLoadingMore) {
      loadStartedRef.current = true
    } else if (loadStartedRef.current) {
      // The load ended without a new card (it failed): stop waiting, Next stays available.
      setWaitingFrom(null)
    }
  }, [isWaiting, waitingFrom, next, isLoadingMore, onSelect])

  // Load the neighbours in the background, so Previous and Next show them at once.
  const previousId = previous?.id
  const nextId = next?.id
  useEffect(() => {
    if (status !== 'success') return
    if (previousId !== undefined) prefetchPokemonProfile(previousId)
    if (nextId !== undefined) prefetchPokemonProfile(nextId)
  }, [status, previousId, nextId])

  function goPrevious() {
    if (!previous) return
    setDirection(-1)
    onSelect(previous.id)
  }

  function goNext() {
    if (next) {
      setDirection(1)
      onSelect(next.id)
    } else if (canLoadNext && !isWaiting) {
      // Wait only for a load that started now or was already running; otherwise Next would
      // keep its spinner with nothing to wait for.
      const started = onLoadMore()
      if (started || isLoadingMore) {
        loadStartedRef.current = false
        setWaitingFrom(id)
      }
    }
  }

  // Lend the current handler to the dialog container, after each render.
  useLayoutEffect(() => {
    keyHandlerRef.current = handleKeyDown
  })

  function handleKeyDown(event: KeyboardEvent) {
    // Leave shortcuts such as Alt+Left (browser Back) and handled keys to their owners.
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
      return
    }
    // Arrow keys in a text field move the caret, not the dialog.
    if (event.target instanceof HTMLInputElement) return
    if (event.key === 'ArrowLeft') goPrevious()
    if (event.key === 'ArrowRight') goNext()
  }

  let content: ReactNode
  if (status === 'success' && profile) {
    content = (
      <>
        <PokemonProfileView
          profile={profile}
          renderName={(name, className) => (
            <DialogTitle className={className}>{name}</DialogTitle>
          )}
        />
        <DialogDescription className="sr-only">
          {`Details of ${formatPokemonName(profile.name)}, ${formatPokemonNumber(profile.id)}`}
        </DialogDescription>
      </>
    )
  } else {
    const errorTitle = isNotFound ? 'Pokémon not found' : "Couldn't load Pokémon details"
    content = (
      <>
        <DialogTitle className="sr-only">
          {status === 'error' ? errorTitle : 'Loading Pokémon…'}
        </DialogTitle>
        <DialogDescription className="sr-only">
          {`Details of Pokémon ${formatPokemonNumber(id)}`}
        </DialogDescription>
        {status === 'error' ? (
          <div className="grid h-full content-center py-8 pr-8">
            {isNotFound ? (
              // Trying again cannot help, so there is no "Try again".
              <ErrorMessage
                title={errorTitle}
                message={`PokéAPI has no Pokémon ${formatPokemonNumber(id)}.`}
              />
            ) : (
              <ErrorMessage
                title={errorTitle}
                message={error ?? 'Something went wrong. Please try again.'}
                onRetry={retry}
              />
            )}
          </div>
        ) : (
          <div role="status" aria-label="Loading Pokémon details" className="h-full">
            <PokemonProfileSkeleton />
          </div>
        )}
      </>
    )
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <DialogClose asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Close"
          className="absolute top-3 right-3 z-10 rounded-full text-muted-foreground hover:text-foreground"
        >
          <X className="size-5" aria-hidden="true" />
        </Button>
      </DialogClose>

      {/* The slide stays inside this box, so the dialog keeps its size. */}
      <div className="relative min-h-0 flex-1 overflow-hidden">
        <AnimatePresence mode="wait" initial={false} custom={direction}>
          <motion.div
            key={id}
            custom={direction}
            variants={SLIDE}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.16, ease: 'easeOut' }}
            className="h-full"
          >
            {content}
          </motion.div>
        </AnimatePresence>
      </div>

      {index >= 0 && (
        <nav
          aria-label="Other Pokémon"
          className="mt-5 flex shrink-0 items-center justify-between gap-3 border-t border-border/60 pt-4"
        >
          <Button
            variant="outline"
            size="sm"
            // aria-disabled, not disabled: a disabled button drops keyboard focus to <body>.
            aria-disabled={!previous}
            className={NAV_BUTTON}
            onClick={goPrevious}
            aria-label={previous ? `Previous: ${formatPokemonName(previous.name)}` : 'Previous'}
          >
            <ChevronLeft aria-hidden="true" />
            Previous
          </Button>
          {canLoadNext && !isWaiting && loadMoreError && (
            // The grid's own message is hidden under the dialog, so Next explains it here.
            <p role="alert" className="min-w-0 flex-1 text-center text-xs text-destructive">
              Couldn't load more Pokémon. Press Next to try again.
            </p>
          )}
          <Button
            variant="outline"
            size="sm"
            aria-disabled={!next && !canLoadNext}
            aria-busy={isWaiting}
            className={NAV_BUTTON}
            onClick={goNext}
            aria-label={next ? `Next: ${formatPokemonName(next.name)}` : 'Next'}
          >
            Next
            {isWaiting ? (
              <Loader2 className="animate-spin" aria-hidden="true" />
            ) : (
              <ChevronRight aria-hidden="true" />
            )}
          </Button>
        </nav>
      )}
    </div>
  )
}
