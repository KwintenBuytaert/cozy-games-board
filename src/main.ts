import { createApp } from 'vue'
import App from './App.vue'
import './app.css'
import './install'
import { startRouter } from './router'
import { routes } from './routes'
import { startTheme } from './theme'

startTheme()
startRouter(routes)
createApp(App).mount('#app')

// Only in the built app: during development a cache would hide your changes.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch((error) => {
    console.error('Offline support could not be started', error)
  })
}
