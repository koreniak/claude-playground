import { createBrowserRouter, Navigate, type RouteObject } from 'react-router'

import { HomePage } from '@/pages/home'
import { PokemonCatalogPage } from '@/pages/pokemon-catalog'

import { RootLayout } from './layouts/RootLayout'

export const routes: RouteObject[] = [
  {
    path: '/',
    element: <RootLayout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'pokemon', element: <PokemonCatalogPage /> },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
]

export const router = createBrowserRouter(routes, { basename: import.meta.env.BASE_URL })
