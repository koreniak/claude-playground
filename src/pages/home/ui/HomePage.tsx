import { motion, type Variants } from 'motion/react'
import { ArrowRight, Database, LayoutGrid, Sparkles } from 'lucide-react'
import { Link } from 'react-router'

import { BallIcon, Button, Card, CardContent } from '@/shared/ui'

const heroContainer: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.12, delayChildren: 0.1 } },
}

const heroItem: Variants = {
  hidden: { opacity: 0, y: 18 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.55, ease: 'easeOut' } },
}

/** Soft colored shapes in Pokémon type colors that slowly float behind the hero. */
const BLOBS = [
  { color: 'var(--color-type-fire)', className: 'top-[8%] left-[6%] size-56', x: 24, y: -18, duration: 14 },
  { color: 'var(--color-type-water)', className: 'top-[18%] right-[4%] size-72', x: -30, y: 22, duration: 17 },
  { color: 'var(--color-type-grass)', className: 'bottom-[6%] left-[22%] size-64', x: 18, y: 26, duration: 19 },
  { color: 'var(--color-type-electric)', className: 'right-[24%] bottom-[12%] size-40', x: -16, y: -20, duration: 12 },
] as const

const FEATURES = [
  {
    icon: LayoutGrid,
    title: 'Browse the catalog',
    text: 'Every Pokémon as a clean card with its artwork, number and name.',
  },
  {
    icon: Sparkles,
    title: 'See every type',
    text: 'The primary type is color-coded, so you can spot fire, water or grass at a glance.',
  },
  {
    icon: Database,
    title: 'Live data from PokéAPI',
    text: 'Cards load straight from the open PokéAPI, 24 at a time, with more on demand.',
  },
] as const

export function HomePage() {
  return (
    <main>
      <section className="relative isolate flex min-h-[calc(100svh-4rem)] items-center overflow-hidden">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
          {BLOBS.map((blob) => (
            <motion.div
              key={blob.className}
              className={`absolute rounded-full opacity-25 blur-3xl ${blob.className}`}
              style={{ backgroundColor: blob.color }}
              animate={{ x: [0, blob.x, 0], y: [0, blob.y, 0], scale: [1, 1.08, 1] }}
              transition={{ duration: blob.duration, repeat: Infinity, ease: 'easeInOut' }}
            />
          ))}
          <motion.div
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-foreground/[0.04]"
            animate={{ rotate: 360 }}
            transition={{ duration: 60, repeat: Infinity, ease: 'linear' }}
          >
            <BallIcon className="size-[34rem] max-w-[90vw] [&_circle]:fill-transparent [&_path]:fill-transparent" />
          </motion.div>
        </div>

        <motion.div
          className="mx-auto flex max-w-3xl flex-col items-center px-5 py-16 text-center sm:px-8"
          variants={heroContainer}
          initial="hidden"
          animate="visible"
        >
          <motion.p
            variants={heroItem}
            className="rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-xs font-semibold tracking-[0.2em] text-primary uppercase"
          >
            Your pocket Pokédex
          </motion.p>

          <motion.h1
            variants={heroItem}
            className="mt-6 text-5xl font-bold tracking-tight text-balance text-foreground sm:text-6xl"
          >
            Explore the world of{' '}
            <span className="bg-linear-to-r from-[var(--color-type-fire)] via-primary to-[var(--color-type-psychic)] bg-clip-text text-transparent">
              Pokémon
            </span>
          </motion.h1>

          <motion.p
            variants={heroItem}
            className="mt-5 max-w-xl text-lg text-pretty text-muted-foreground"
          >
            Pokédex is a fast, friendly catalog of Pokémon. Scroll through official artwork,
            numbers, names and primary types, all loaded live from PokéAPI.
          </motion.p>

          <motion.div variants={heroItem} className="mt-10">
            <motion.div
              className="rounded-full"
              animate={{
                boxShadow: [
                  '0 10px 30px -12px oklch(0.58 0.2 25 / 0.35)',
                  '0 16px 44px -10px oklch(0.58 0.2 25 / 0.6)',
                  '0 10px 30px -12px oklch(0.58 0.2 25 / 0.35)',
                ],
              }}
              transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
              whileHover={{ y: -2, scale: 1.03 }}
              whileTap={{ scale: 0.98 }}
            >
              <Button asChild size="lg" className="group h-12 rounded-full px-8 text-base">
                <Link to="/pokemon">
                  Go to Pokémon
                  <ArrowRight
                    aria-hidden="true"
                    className="transition-transform duration-300 group-hover:translate-x-1 motion-reduce:transition-none"
                  />
                </Link>
              </Button>
            </motion.div>
          </motion.div>
        </motion.div>
      </section>

      <section aria-labelledby="features-title" className="mx-auto max-w-7xl px-5 pb-20 sm:px-8">
        <h2 id="features-title" className="sr-only">
          Features
        </h2>
        <ul className="grid gap-5 md:grid-cols-3">
          {FEATURES.map((feature, index) => (
            <motion.li
              key={feature.title}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ duration: 0.5, ease: 'easeOut', delay: index * 0.1 }}
            >
              <Card className="h-full border-border/60 shadow-card transition-[translate,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-card-hover motion-reduce:transition-none motion-reduce:hover:translate-y-0">
                <CardContent className="flex flex-col gap-3">
                  <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <feature.icon className="size-5" aria-hidden="true" />
                  </span>
                  <h3 className="text-base font-semibold tracking-tight text-foreground">
                    {feature.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">{feature.text}</p>
                </CardContent>
              </Card>
            </motion.li>
          ))}
        </ul>
      </section>
    </main>
  )
}
