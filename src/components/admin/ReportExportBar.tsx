'use client';

import { useState } from 'react';
import { Download, FileSpreadsheet } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { getBangkokParts } from '@/lib/date';
import { cn } from '@/lib/utils';

const THAI_MONTH_OPTIONS = [
  { value: '', label: 'ทั้งปี (ทุกเดือน)' },
  { value: '1', label: 'มกราคม' },
  { value: '2', label: 'กุมภาพันธ์' },
  { value: '3', label: 'มีนาคม' },
  { value: '4', label: 'เมษายน' },
  { value: '5', label: 'พฤษภาคม' },
  { value: '6', label: 'มิถุนายน' },
  { value: '7', label: 'กรกฎาคม' },
  { value: '8', label: 'สิงหาคม' },
  { value: '9', label: 'กันยายน' },
  { value: '10', label: 'ตุลาคม' },
  { value: '11', label: 'พฤศจิกายน' },
  { value: '12', label: 'ธันวาคม' },
] as const;

export function ReportExportBar({
  compact = false,
  className,
}: {
  compact?: boolean;
  className?: string;
}) {
  const { showToast } = useToast();
  const nowParts = getBangkokParts(new Date());
  const [month, setMonth] = useState<string>(String(nowParts.month));
  const [year, setYear] = useState<string>(String(nowParts.year));
  const [downloading, setDownloading] = useState(false);

  const yearOptions = Array.from({ length: 5 }, (_, idx) => nowParts.year - idx);

  async function handleDownload() {
    if (downloading) return;
    setDownloading(true);
    try {
      const params = new URLSearchParams({ year });
      if (month) params.set('month', month);
      const url = `/api/reports/export?${params.toString()}`;
      const response = await fetch(url);
      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as { error?: string } | null;
        showToast(data?.error ?? 'ไม่สามารถส่งออกรายงาน Excel ได้', 'error');
        return;
      }
      const blob = await response.blob();
      const suffix = month ? `${year}-${month.padStart(2, '0')}` : `${year}-ALL`;
      const filename = `kice-vehicle-report-${suffix}.xlsx`;
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(objectUrl);
      showToast(`ดาวน์โหลดรายงาน ${filename} เรียบร้อยแล้ว`, 'success');
    } catch {
      showToast('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์เพื่อส่งออกรายงานได้', 'error');
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div
      className={cn(
        'matte-panel flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between',
        compact && 'p-3 sm:p-4',
        className,
      )}
    >
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-matte-border bg-matte-elevated text-matte-text-primary">
          <FileSpreadsheet className="h-5 w-5" aria-hidden="true" />
        </span>
        <div>
          <p className="text-sm font-semibold leading-normal text-matte-text-primary">
            ส่งออกรายงาน Excel ประจำเดือน (.xlsx)
          </p>
          <p className="mt-0.5 text-xs leading-relaxed text-matte-text-secondary">
            สรุป KPI ภาพรวม, รายการจองรถพร้อมเลขไมล์/ค่าน้ำมัน และประวัติซ่อมบำรุง (3 ชีต)
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <select
          aria-label="เลือกเดือนสำหรับส่งออกรายงาน"
          value={month}
          onChange={(event) => setMonth(event.target.value)}
          className="select-base h-10 w-auto min-w-[140px] py-0 text-xs"
          disabled={downloading}
        >
          {THAI_MONTH_OPTIONS.map((opt) => (
            <option key={opt.value || 'all'} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>

        <select
          aria-label="เลือกปีสำหรับส่งออกรายงาน"
          value={year}
          onChange={(event) => setYear(event.target.value)}
          className="select-base h-10 w-auto min-w-[110px] py-0 font-inter text-xs tabular-nums"
          disabled={downloading}
        >
          {yearOptions.map((y) => (
            <option key={y} value={String(y)}>
              พ.ศ. {y + 543}
            </option>
          ))}
        </select>

        <Button
          variant="primary"
          size="sm"
          loading={downloading}
          onClick={handleDownload}
          className="h-10 px-4"
        >
          {!downloading ? <Download className="h-4 w-4" aria-hidden="true" /> : null}
          ดาวน์โหลด .xlsx
        </Button>
      </div>
    </div>
  );
}
