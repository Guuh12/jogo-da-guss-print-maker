// A resolução interna do mundo varia em degraus. A interface e a qualidade
// gravada pelo jogador permanecem intactas. Pausas não entram na média.
export class Resolution {
  level = 0
  fast = 0
  frames = 0
  duration = 0

  reset() {
    this.level = this.fast = this.frames = this.duration = 0
  }

  ratio(dpr, quality) {
    const cap = Math.min(dpr, quality)
    return Math.min(cap, Math.max(.5, cap * [1, .85, .72, .62][this.level]))
  }

  sample(ms) {
    if (ms <= 0 || ms > 350) return false
    this.frames++
    this.duration += ms
    if (this.duration < 1600) return false
    const mean = this.duration / this.frames
    this.duration = this.frames = 0
    this.fast = mean < 18.6 ? this.fast + 1 : 0
    if (mean > 29 && this.level < 3) {
      this.level++
      return true
    }
    if (this.fast >= 4 && this.level > 0) {
      this.fast = 0
      this.level--
      return true
    }
    return false
  }
}
