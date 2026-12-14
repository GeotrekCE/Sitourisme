'use strict'

async function putMultipart(url, fields, accessToken) {
  const form = new FormData()
  for (const [name, field] of Object.entries(fields)) {
    if (field && typeof field === 'object' && 'options' in field) {
      const { filename, contentType } = field.options
      form.append(name, new Blob([field.value], { type: contentType }), filename)
    } else if (field != null) {
      form.append(name, String(field))
    }
  }

  const response = await fetch(url, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: 'application/json'
    },
    // Apidae write requests historically return redirects to their callers.
    redirect: 'manual',
    body: form
  })

  let body = await response.text()
  try {
    body = JSON.parse(body)
  } catch {
    // Preserve upstream error text when Apidae's response is not JSON.
  }
  return { statusCode: response.status, body }
}

module.exports = { putMultipart }
