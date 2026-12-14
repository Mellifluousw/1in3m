// A Reel is a list of beats. Edit the text or add beats, then render.
export type Beat = {
  scene: string // file in public/scenes
  age: number
  text: string
  choice?: [string, string, 0 | 1] // two options and which one gets picked
}

export type Story = { hook: [string, string]; beats: Beat[]; tag: string; ask: string; cta: string }

export const LIFE: Story = {
  hook: ['3 сая хүн.', 'Нэг нь чи.'],
  beats: [
    { scene: 'birth', age: 0, text: 'Хөдөө, гэрт төрлөө.' },
    { scene: 'child', age: 7, text: 'Гэр хороололд өсөж байна.' },
    { scene: 'school', age: 18, text: 'ЭЕШ-ийн дараа юу хийх вэ?', choice: ['Их сургууль', 'Ажилд орох', 0] },
    { scene: 'wedding', age: 29, text: 'Хуримаа хийлээ.' },
    { scene: 'old', age: 74, text: 'Бүх зүйлээ эргэн санав.' },
  ],
  tag: 'Нэг амьдрал. Сая боломж.',
  ask: 'Чи ямар амьдрал туулах вэ?',
  cta: 'Тоглох линк bio-д',
}

export const FPS = 30
export const HOOK = 75 // frames
export const BEAT = 75
export const END = 120
export const duration = (s: Story) => HOOK + s.beats.length * BEAT + END
