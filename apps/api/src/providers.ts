import type { WatermarkConfigDTO } from '@fixflow/shared';

export interface VideoPlaybackRequest {
  videoUrl: string;
  studentName: string;
  studentPhone: string;
  studentCode: string;
}

export interface VideoPlaybackResponse {
  streamUrl: string;
  watermark: WatermarkConfigDTO;
}

export interface VideoProvider {
  name: string;
  getPlayback(req: VideoPlaybackRequest): VideoPlaybackResponse;
}

export class DemoVideoProvider implements VideoProvider {
  name = 'demo-mp4';
  getPlayback(req: VideoPlaybackRequest): VideoPlaybackResponse {
    return {
      streamUrl: req.videoUrl,
      watermark: {
        text: `${req.studentName} • ${req.studentPhone}`,
        subtext: `FixFlow DRM • ${req.studentCode}`,
        studentCode: req.studentCode,
      },
    };
  }
}

export interface PaymentChargeRequest {
  amountEgp: number;
  method: 'vodafone_cash' | 'fawry' | 'card';
  studentPhone: string;
  courseTitle: string;
  walletPhone?: string;
}

export interface PaymentChargeResult {
  status: 'paid' | 'pending' | 'failed';
  reference: string;
  provider: string;
}

export interface PaymentProvider {
  name: string;
  charge(req: PaymentChargeRequest): Promise<PaymentChargeResult>;
}

export class MockPaymentProvider implements PaymentProvider {
  name = 'mock-paymob';
  async charge(req: PaymentChargeRequest): Promise<PaymentChargeResult> {
    const prefix =
      req.method === 'vodafone_cash' ? 'VFC' : req.method === 'fawry' ? 'FWR' : 'CRD';
    const randomPart = Math.floor(100000 + Math.random() * 900000);
    return {
      status: 'paid',
      reference: `${prefix}-${randomPart}`,
      provider: this.name,
    };
  }
}

export interface ParentWhatsAppSummaryInput {
  teacherName: string;
  parentPhone: string;
  studentName: string;
  studentCode: string;
  activeCoursesCount: number;
  avgExamPct: number;
  attendanceRatePct: number;
  latestExamLine?: string;
}

export interface WhatsAppProvider {
  name: string;
  buildParentReport(input: ParentWhatsAppSummaryInput): { text: string; url: string };
}

function normalizeEgyptWhatsApp(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.startsWith('20')) return digits;
  if (digits.startsWith('0')) return `2${digits}`;
  return `20${digits}`;
}

export class WaMeWhatsAppProvider implements WhatsAppProvider {
  name = 'wa-me-demo';
  buildParentReport(input: ParentWhatsAppSummaryInput): { text: string; url: string } {
    const lines = [
      `السلام عليكم ورحمة الله وبركاته 👋`,
      `تقرير متابعة الطالب من منصة *${input.teacherName}*`,
      ``,
      `👤 الطالب: ${input.studentName} (${input.studentCode})`,
      `📚 الكورسات المفعّلة: ${input.activeCoursesCount}`,
      `📝 متوسط درجات الامتحانات: ${input.avgExamPct}%`,
      `✅ نسبة الحضور في القاعة: ${input.attendanceRatePct}%`,
    ];
    if (input.latestExamLine) {
      lines.push(`🏆 آخر امتحان: ${input.latestExamLine}`);
    }
    lines.push(``, `تم إرسال التقرير تلقائياً عبر منصة FixFlow Tech.`);
    const text = lines.join('\n');
    const waNumber = normalizeEgyptWhatsApp(input.parentPhone);
    const url = `https://wa.me/${waNumber}?text=${encodeURIComponent(text)}`;
    return { text, url };
  }
}

export interface AppProviders {
  video: VideoProvider;
  payment: PaymentProvider;
  whatsapp: WhatsAppProvider;
}

export function createDefaultProviders(): AppProviders {
  return {
    video: new DemoVideoProvider(),
    payment: new MockPaymentProvider(),
    whatsapp: new WaMeWhatsAppProvider(),
  };
}
