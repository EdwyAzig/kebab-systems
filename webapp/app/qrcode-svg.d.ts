declare module 'qrcode-svg' {
  export default class QRCode {
    constructor(options: { content: string; padding?: number; width?: number; height?: number; color?: string; background?: string; ecl?: string; container?: string; xmlDeclaration?: boolean });
    svg(): string;
  }
}
