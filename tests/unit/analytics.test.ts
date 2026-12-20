import { expect, it } from 'vitest'
import { redactPageUrl } from '../../src/app/analytics'

it.each(['', '?q=private', '#notes', '?project=mk5i&view=realistic#notes'])(
  'keeps the page path and strips private URL details (%s)',
  (suffix) => {
    const url = 'https://example.org/simulators/wiring'
    expect(redactPageUrl({ type: 'pageview', url: url + suffix })).toEqual({ type: 'pageview', url })
  },
)
