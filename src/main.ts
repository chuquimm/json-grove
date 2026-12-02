import { createApp } from 'vue'
import App from './App.vue'
import { createAppI18n } from './i18n/create-app-i18n.ts'
import { startSession } from './shared/session/session.ts'
import { useCurrentFile } from './shared/state/use-current-file.ts'
import './styles/main.css'

const session = startSession()

createApp(App).use(createAppI18n()).mount('#app')

if (session.initialFile)
  void useCurrentFile().open(session.initialFile)
