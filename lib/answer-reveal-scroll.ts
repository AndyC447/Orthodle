type RevealElement = Pick<HTMLElement, 'getBoundingClientRect'>

export function answerRevealScrollTop(support: RevealElement | null, answer: RevealElement | null, scrollY: number, headerBottom = 0) {
  const supportRect = support?.getBoundingClientRect()
  const target = supportRect && supportRect.height > 0 ? supportRect : answer?.getBoundingClientRect()
  if (!target) return scrollY
  return Math.max(0, target.top + scrollY - Math.max(0, headerBottom) - 8)
}
