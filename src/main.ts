import { createApp } from 'vue'
import { createPinia } from 'pinia'
import router from '@/router'
import App from './App.vue'
import { initTheme } from '@/common/composables/useTheme'
import { trackDialogTriggers } from '@/common/lib/dialogTrigger'
import { markPlatform } from '@/common/lib/platform'
import './style.css'

// Theme and platform marks go on <html> before the first paint, so there is no flash.
initTheme()
markPlatform()
trackDialogTriggers(document)

const app = createApp(App)
app.use(createPinia())
app.use(router)
app.mount('#app')
