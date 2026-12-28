/**
 * Bộ nhận diện sự hiện diện người đứng đối diện Kiosk (Face / Proximity Gate)
 * - Ưu tiên API native `FaceDetector` của trình duyệt (nếu Chrome/Edge/Android hỗ trợ) — 0 KB tải thêm!
 * - Tự động fallback sang kiểm tra độ sáng + chuyển động vùng trung tâm camera nếu trình duyệt chưa có FaceDetector.
 * Mục tiêu: giúp Kiosk biết có người đang đứng trực tiếp trước màn hình để tập trung nghe người đó
 * và hạn chế bắt tạp âm ở xa khi không có ai đối diện.
 */

export interface PresenceResult {
  personInFront: boolean;
  confidence: 'face' | 'motion' | 'idle';
  faceCount: number;
}

export class CitizenPresenceTracker {
  private detector: any = null;
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D | null;
  private prevGray: Uint8Array | null = null;
  private lastMotionTs = 0;

  constructor() {
    this.canvas = document.createElement('canvas');
    this.canvas.width = 96;
    this.canvas.height = 72;
    this.ctx = this.canvas.getContext('2d', { willReadFrequently: true });

    try {
      const FD = (window as any).FaceDetector;
      if (typeof FD === 'function') {
        this.detector = new FD({ fastMode: true, maxDetectedFaces: 3 });
      }
    } catch {
      this.detector = null;
    }
  }

  public async check(video: HTMLVideoElement): Promise<PresenceResult> {
    if (!video || video.readyState < 2 || !video.videoWidth) {
      return { personInFront: false, confidence: 'idle', faceCount: 0 };
    }

    // 1. Dùng native FaceDetector nếu trình duyệt hỗ trợ
    if (this.detector) {
      try {
        const faces = await this.detector.detect(video);
        const vw = video.videoWidth;
        // Chỉ coi là người đang nói chuyện trực tiếp nếu khuôn mặt chiếm >= 8% chiều rộng khung hình
        const closeFaces = Array.isArray(faces)
          ? faces.filter((f: any) => (f?.boundingBox?.width || 0) >= vw * 0.08)
          : [];
        if (closeFaces.length > 0) {
          this.lastMotionTs = Date.now();
          return { personInFront: true, confidence: 'face', faceCount: closeFaces.length };
        }
        return { personInFront: false, confidence: 'idle', faceCount: 0 };
      } catch {
        // Fallback sang đo chuyển động vùng giữa
        this.detector = null;
      }
    }

    // 2. Fallback nhẹ: so sánh chuyển động vùng trung tâm (nơi người đứng hỏi Kiosk)
    if (!this.ctx) return { personInFront: true, confidence: 'idle', faceCount: 0 };
    const w = this.canvas.width;
    const h = this.canvas.height;
    this.ctx.drawImage(video, 0, 0, w, h);
    const data = this.ctx.getImageData(0, 0, w, h).data;
    const gray = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) {
      const p = i * 4;
      gray[i] = (data[p] * 3 + data[p + 1] * 6 + data[p + 2]) / 10;
    }

    let centerDiff = 0;
    let centerCount = 0;
    if (this.prevGray) {
      const x0 = Math.floor(w * 0.2);
      const x1 = Math.floor(w * 0.8);
      const y0 = Math.floor(h * 0.12);
      const y1 = Math.floor(h * 0.9);
      for (let y = y0; y < y1; y++) {
        for (let x = x0; x < x1; x++) {
          const idx = y * w + x;
          centerDiff += Math.abs(gray[idx] - this.prevGray[idx]);
          centerCount++;
        }
      }
    }
    this.prevGray = gray;

    const avgDiff = centerCount > 0 ? centerDiff / centerCount : 0;
    if (avgDiff >= 2.2) {
      this.lastMotionTs = Date.now();
    }
    // Giữ trạng thái "có người" trong 15 giây sau cử động gần nhất (không bị ngắt khi ngồi yên hỏi bài!)
    const active = this.lastMotionTs === 0 || Date.now() - this.lastMotionTs < 15000;
    return {
      personInFront: active,
      confidence: active ? 'motion' : 'idle',
      faceCount: active ? 1 : 0,
    };
  }

  public reset(): void {
    this.prevGray = null;
    this.lastMotionTs = 0;
  }
}
