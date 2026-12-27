/** Outfits from the shop. They change only the look, and a bought one fits every ninja. */
export interface Skin {
  id: string; name: string; price: number
  suit: number; scarf: number; rim: number
  /** What the ninja leaves behind */
  trail?: 'snow' | 'neon' | 'mist' | 'gold' | 'rainbow'
  alpha?: number
}

export const SKINS: Skin[] = [
  { id: 'forest', name: 'Лесной', price: 200, suit: 0x2f9e4f, scarf: 0xf2c230, rim: 0xb8ffb0 },
  { id: 'ice', name: 'Ледяной', price: 400, suit: 0x4fb4ee, scarf: 0xf4fbff, rim: 0xd8f6ff, trail: 'snow' },
  { id: 'neon', name: 'Неоновый', price: 600, suit: 0xf032a8, scarf: 0x00f0ff, rim: 0xff9be6, trail: 'neon' },
  { id: 'ghost', name: 'Призрак', price: 900, suit: 0xdfe4ff, scarf: 0xa9a2ec, rim: 0xffffff, trail: 'mist', alpha: 0.72 },
  { id: 'gold', name: 'Золотой', price: 1500, suit: 0xf0ad1e, scarf: 0xb3202c, rim: 0xffe9a0, trail: 'gold' },
  { id: 'rainbow', name: 'Радужный', price: 2500, suit: 0xf2f2f2, scarf: 0xffffff, rim: 0xffffff, trail: 'rainbow' }
]
export const findSkin = (id: string | undefined): Skin | null => SKINS.find((s) => s.id === id) ?? null
