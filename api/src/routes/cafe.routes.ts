import { Hono } from 'hono'
import { getCafesController, type AppEnv } from '../controllers/cafe.controller'

export const cafeRoutes = new Hono<AppEnv>()

cafeRoutes.get('/cafes', getCafesController)
