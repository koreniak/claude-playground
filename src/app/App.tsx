import { MotionConfig } from 'motion/react'
import { RouterProvider } from 'react-router'

import { router } from './router'

export function App() {
  return (
    // Respect the OS "reduce motion" setting for every motion animation.
    <MotionConfig reducedMotion="user">
      <RouterProvider router={router} />
    </MotionConfig>
  )
}
