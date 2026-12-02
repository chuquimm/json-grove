import type { Ref } from 'vue'
import { onBeforeUnmount, onMounted } from 'vue'

export function useUnsavedWarning(isDirty: Ref<boolean>): void {
  function handleBeforeUnload(event: BeforeUnloadEvent): void {
    if (!isDirty.value)
      return
    event.preventDefault()
    event.returnValue = ''
  }

  onMounted(() => {
    window.addEventListener('beforeunload', handleBeforeUnload)
  })

  onBeforeUnmount(() => {
    window.removeEventListener('beforeunload', handleBeforeUnload)
  })
}
