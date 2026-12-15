type AnimationJob = { callback: FrameRequestCallback; nativeId: number | null }
type Controller = { document: Document; setActive: (active: boolean) => void }
const controllers = new WeakMap<Window, Controller>()

/** Pause a same-origin animation without unloading its artwork or losing its pose. */
export function setFrameAnimationActive(frame: HTMLIFrameElement | null, active: boolean) {
  const win = frame?.contentWindow
  if (!win || !win.document.body) return
  let controller = controllers.get(win)
  if (!controller || controller.document !== win.document) {
    const request = win.requestAnimationFrame.bind(win)
    const cancel = win.cancelAnimationFrame.bind(win)
    const jobs = new Map<number, AnimationJob>()
    let enabled = true, nextId = -1
    const schedule = (id: number, job: AnimationJob) => {
      job.nativeId = request(time => {
        job.nativeId = null
        if (!enabled) return
        jobs.delete(id)
        job.callback(time)
      })
    }
    win.requestAnimationFrame = callback => {
      const id = nextId--, job: AnimationJob = { callback, nativeId: null }
      jobs.set(id, job)
      if (enabled) schedule(id, job)
      return id
    }
    win.cancelAnimationFrame = id => {
      const job = jobs.get(id)
      if (job) {
        if (job.nativeId !== null) cancel(job.nativeId)
        jobs.delete(id)
      } else if (id >= 0) cancel(id)
    }
    controller = {
      document: win.document,
      setActive(value) {
        if (win.document.body.dataset.animationActive !== String(value)) win.document.body.dataset.animationActive = String(value)
        if (enabled === value) return
        enabled = value
        for (const [id, job] of jobs) {
          if (value) schedule(id, job)
          else if (job.nativeId !== null) { cancel(job.nativeId); job.nativeId = null }
        }
      },
    }
    controllers.set(win, controller)
  }
  controller.setActive(active)
}
