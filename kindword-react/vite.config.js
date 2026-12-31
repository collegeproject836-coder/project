import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Relative paths, so the built site also works inside a folder such as example.com/jobs/
export default defineConfig({
  base: './',
  plugins: [react()],
})
