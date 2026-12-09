/**
 * Shop settings for the keepsake pack. Fill in the payment details before launch.
 * keepsakePaid: false makes the pack free: no price, no lock screen, no payment form.
 * Keep it false until a server-verified payment flow and a registered business exist (audit, Phase 7).
 */
export const SHOP = {
  keepsakePaid: false,
  /** Price in tögrög. */
  priceMnt: 9900,
  /** How players pay and get a code. Empty fields are hidden. */
  pay: {
    bank: '',
    account: '',
    holder: '',
    /** Where players send the transfer screenshot and receive their code (Facebook page, Instagram, phone). */
    contact: '',
  },
}
