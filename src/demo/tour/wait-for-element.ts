// Resolves with the first element that matches as soon as it is on the page,
// or with null after the timeout or when the signal aborts. The pages load
// their data first, so a step's target often shows up a moment later
export function waitForElement(
  selector: string,
  { timeout, signal }: { timeout: number; signal?: AbortSignal },
) {
  return new Promise<Element | null>((resolve) => {
    const found = document.querySelector(selector)

    if (found || signal?.aborted) {
      resolve(found)
      return
    }

    const observer = new MutationObserver(() => {
      const element = document.querySelector(selector)

      if (element) {
        finish(element)
      }
    })
    const timer = setTimeout(() => finish(null), timeout)
    const onAbort = () => finish(null)

    function finish(element: Element | null) {
      observer.disconnect()
      clearTimeout(timer)
      signal?.removeEventListener('abort', onAbort)
      resolve(element)
    }

    signal?.addEventListener('abort', onAbort)
    observer.observe(document.body, { childList: true, subtree: true })
  })
}
