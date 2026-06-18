export function delay(ms = 420) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export function ok(data = null, message = '操作成功') {
  return { ok: true, data, message }
}

export function fail(code, message) {
  return { ok: false, code, message }
}

export async function withLatency(handler, ms) {
  await delay(ms ?? 260 + Math.floor(Math.random() * 360))
  try {
    return handler()
  } catch (error) {
    return fail(error.code || 'UNKNOWN_ERROR', error.message || '操作失败')
  }
}

export function createError(code, message) {
  const error = new Error(message)
  error.code = code
  return error
}
