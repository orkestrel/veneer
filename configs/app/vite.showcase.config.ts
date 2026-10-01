import { defineConfig } from 'vite'
import { appShowcase } from '../../vite.config.ts'

export default defineConfig(({ mode }) => appShowcase(mode))
