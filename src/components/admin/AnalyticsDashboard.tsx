'use client';

import { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Banknote,
  BarChart3,
  CarFront,
  CheckCircle2,
  ClipboardList,
  Download,
  Gauge,
  Wrench,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageHeader } from '@/components/ui/PageHeader';
import { useToast } from '@/components/ui/Toast';
import { formatCurrency, formatNumber, getBangkokParts } from '@/lib/date';
import type { AnalyticsPayload } from '@/app/api/analytics/route';

function KpiTile({
  icon: Icon,
  label,
  value,
  helper,
}: {
  icon: typeof BarChart3;
  label: string;
  value: string;
  helper: string;
}) {
  return (
    <div className="matte-panel p-4">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium text-matte-text-secondary">{label}</p>
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-matte-border bg-matte-elevated text-matte-text-secondary">
          <Icon className="h-4 w-4" aria-hidden="true" />
        </span>
      </div>
      <p className="mt-3 font-inter text-2xl font-semibold leading-none tabular-nums text-matte-text-primary">
        {value}
      </p>
      <p className="mt-2 text-[11px] text-matte-text-muted">{helper}</p>
    </div>
  );
}

const TOOLTIP_STYLE = {
  backgroundColor: '#25282C',
  border: '1px solid #3A3F46',
  borderRadius: '12px',
  color: '#F3F4F6',
  fontSize: '12px',
};

export function AnalyticsDashboard() {
  const { showToast } = useToast();
  const currentYear = getBangkokParts(new Date()).year;
  const yearOptions = Array.from({ length: 5 }, (_, idx) => currentYear - idx);

  const [year, setYear] = useState<number>(currentYear);
  const [data, setData] = useState<AnalyticsPayload | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [exporting, setExporting] = useState<boolean>(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetch(`/api/analytics?year=${year}`)
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('fetch failed'))))
      .then((payload: AnalyticsPayload) => {
        if (active) setData(payload);
      })
      .catch(() => {
        if (active) showToast('ไม่สามารถโหลดข้อมูลสถิติได้ กรุณาลองใหม่', 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [year, showToast]);

  async function handleExportYear() {
    if (exporting) return;
    setExporting(true);
    try {
      const response = await fetch(`/api/reports/export?year=${year}`);
      if (!response.ok) {
        showToast('ส่งออกรายงาน Excel ไม่สำเร็จ', 'error');
        return;
      }
      const blob = await response.blob();
      const filename = `kice-vehicle-report-${year}-ALL.xlsx`;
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
      setExporting(false);
    }
  }

  const hasAnyData = Boolean(
    data && (data.kpi.totalTrips > 0 || data.kpi.totalMaintenanceCost > 0),
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Fleet Analytics"
        icon={BarChart3}
        title="สถิติและรายงานการใช้ยานพาหนะ"
        description="สรุปภาพรวมจำนวนเที่ยว ระยะทาง ค่าน้ำมัน ค่าซ่อมบำรุง และสัดส่วนการใช้งานแยกตามกลุ่มผู้ใช้และแผนกวิชา"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="เลือกปี พ.ศ."
              value={String(year)}
              onChange={(event) => setYear(Number(event.target.value))}
              className="select-base h-11 w-auto min-w-[130px] font-inter text-sm tabular-nums"
            >
              {yearOptions.map((y) => (
                <option key={y} value={String(y)}>
                  ปี พ.ศ. {y + 543}
                </option>
              ))}
            </select>
            <Button variant="primary" loading={exporting} onClick={handleExportYear}>
              {!exporting ? <Download className="h-4 w-4" aria-hidden="true" /> : null}
              Export Excel ทั้งปี
            </Button>
          </div>
        }
      />

      {loading && !data ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div key={idx} className="matte-panel skeleton-shimmer h-28" />
          ))}
        </div>
      ) : !data || !hasAnyData ? (
        <EmptyState
          icon={BarChart3}
          title={`ยังไม่มีข้อมูลการใช้งานในปี พ.ศ. ${year + 543}`}
          description="เมื่อมีการจองรถ บันทึกเลขไมล์ หรือบันทึกซ่อมบำรุงในปีนี้ กราฟและสถิติจะแสดงขึ้นโดยอัตโนมัติ"
        />
      ) : (
        <>
          {/* KPI รายปี */}
          <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
            <KpiTile
              icon={ClipboardList}
              label="จำนวนคำขอจองทั้งหมด"
              value={`${formatNumber(data.kpi.totalTrips)} เที่ยว`}
              helper={`คืนรถแล้ว ${formatNumber(data.kpi.completedTrips)} เที่ยว`}
            />
            <KpiTile
              icon={CheckCircle2}
              label="อัตราการอนุมัติ"
              value={`${data.kpi.approvalRate}%`}
              helper="เทียบกับคำขอที่พิจารณาแล้ว"
            />
            <KpiTile
              icon={Gauge}
              label="ระยะทางใช้งานรวม"
              value={`${formatNumber(data.kpi.totalDistanceKm)} กม.`}
              helper="คำนวณจากเลขไมล์ออก–กลับจริง"
            />
            <KpiTile
              icon={Banknote}
              label="ค่าน้ำมันเชื้อเพลิงรวม"
              value={formatCurrency(data.kpi.totalFuelCost)}
              helper="รวมจากบันทึกการคืนรถ"
            />
            <KpiTile
              icon={Wrench}
              label="ค่าซ่อมบำรุงรวม"
              value={formatCurrency(data.kpi.totalMaintenanceCost)}
              helper="รวมทุกใบแจ้งซ่อมในปีนี้"
            />
          </section>

          {/* กราฟรายเดือน 2 ช่อง */}
          <div className="grid gap-5 xl:grid-cols-2">
            <section className="matte-panel p-5">
              <h2 className="text-base font-semibold text-matte-text-primary">
                จำนวนเที่ยวและระยะทางรายเดือน (ปี พ.ศ. {year + 543})
              </h2>
              <p className="mt-0.5 text-xs text-matte-text-secondary">
                เปรียบเทียบจำนวนเที่ยวการใช้งาน (แกนซ้าย) และระยะทางรวม กม. (แกนขวา)
              </p>
              <div className="mt-4 h-[290px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.monthly} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#3A3F46" vertical={false} />
                    <XAxis dataKey="label" stroke="#A1A8B3" fontSize={12} tickLine={false} />
                    <YAxis yAxisId="left" stroke="#A1A8B3" fontSize={12} tickLine={false} allowDecimals={false} />
                    <YAxis yAxisId="right" orientation="right" stroke="#A1A8B3" fontSize={12} tickLine={false} />
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                    <Legend wrapperStyle={{ fontSize: '12px', color: '#A1A8B3' }} />
                    <Bar yAxisId="left" dataKey="trips" name="จำนวนเที่ยว" fill="#60A5FA" radius={[4, 4, 0, 0]} />
                    <Bar yAxisId="right" dataKey="distanceKm" name="ระยะทาง (กม.)" fill="#22C55E" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="matte-panel p-5">
              <h2 className="text-base font-semibold text-matte-text-primary">
                เปรียบเทียบค่าใช้จ่ายรายเดือน (ค่าน้ำมัน vs ค่าซ่อมบำรุง)
              </h2>
              <p className="mt-0.5 text-xs text-matte-text-secondary">
                หน่วย: บาท (อ้างอิงจากวันที่ใช้งานและวันที่แจ้งซ่อม)
              </p>
              <div className="mt-4 h-[290px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.monthly} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#3A3F46" vertical={false} />
                    <XAxis dataKey="label" stroke="#A1A8B3" fontSize={12} tickLine={false} />
                    <YAxis stroke="#A1A8B3" fontSize={12} tickLine={false} />
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                    <Legend wrapperStyle={{ fontSize: '12px', color: '#A1A8B3' }} />
                    <Bar dataKey="fuelCost" name="ค่าน้ำมัน (บาท)" fill="#F59E0B" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="maintenanceCost" name="ค่าซ่อมบำรุง (บาท)" fill="#EF4444" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
          </div>

          {/* สัดส่วนกลุ่มผู้ใช้ + Top 5 แผนก + Top 5 รถ */}
          <div className="grid gap-5 xl:grid-cols-3">
            {/* สัดส่วนกลุ่มผู้ใช้ */}
            <section className="matte-panel p-5">
              <h2 className="text-base font-semibold text-matte-text-primary">
                สัดส่วนการใช้รถตามกลุ่มผู้ใช้งาน
              </h2>
              <p className="mt-0.5 text-xs text-matte-text-secondary">
                แยกตามประเภทบัญชี (นักเรียน/ครู/ผู้เชี่ยวชาญ)
              </p>
              {data.byUserType.length === 0 ? (
                <p className="mt-8 text-center text-xs text-matte-text-muted">ยังไม่มีข้อมูล</p>
              ) : (
                <>
                  <div className="mt-4 h-[210px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={data.byUserType}
                          dataKey="trips"
                          nameKey="label"
                          cx="50%"
                          cy="50%"
                          innerRadius={52}
                          outerRadius={82}
                          paddingAngle={3}
                        >
                          {data.byUserType.map((entry) => (
                            <Cell key={entry.userType} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip contentStyle={TOOLTIP_STYLE} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <ul className="mt-2 space-y-2 text-xs">
                    {data.byUserType.map((item) => (
                      <li
                        key={item.userType}
                        className="flex items-center justify-between rounded-lg border border-matte-border bg-matte-canvas/40 px-3 py-2"
                      >
                        <span className="inline-flex items-center gap-2 text-matte-text-primary">
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: item.color }}
                          />
                          {item.label}
                        </span>
                        <span className="font-inter font-medium tabular-nums text-matte-text-secondary">
                          {formatNumber(item.trips)} เที่ยว · {formatNumber(item.distanceKm)} กม.
                        </span>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </section>

            {/* Top 5 แผนก */}
            <section className="matte-panel p-5">
              <h2 className="text-base font-semibold text-matte-text-primary">
                Top 5 แผนกวิชา / ฝ่ายที่ใช้รถบ่อยที่สุด
              </h2>
              <p className="mt-0.5 text-xs text-matte-text-secondary">
                เรียงตามจำนวนเที่ยวการใช้งานประจำปี
              </p>
              {data.topDepartments.length === 0 ? (
                <p className="mt-8 text-center text-xs text-matte-text-muted">ยังไม่มีข้อมูล</p>
              ) : (
                <ul className="mt-4 divide-y divide-matte-border">
                  {data.topDepartments.map((dept, index) => (
                    <li key={dept.department} className="flex items-center justify-between gap-3 py-3">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-matte-border bg-matte-elevated font-inter text-xs font-semibold tabular-nums text-matte-text-secondary">
                          {index + 1}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-matte-text-primary">
                            {dept.department}
                          </p>
                          <p className="text-[11px] tabular-nums text-matte-text-muted">
                            ระยะทาง {formatNumber(dept.distanceKm)} กม. · น้ำมัน {formatCurrency(dept.fuelCost)}
                          </p>
                        </div>
                      </div>
                      <span className="shrink-0 rounded-full border border-matte-border bg-matte-canvas/60 px-2.5 py-1 font-inter text-xs font-semibold tabular-nums text-matte-text-primary">
                        {formatNumber(dept.trips)} เที่ยว
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* Top 5 รถที่ใช้งานหนักที่สุด */}
            <section className="matte-panel p-5">
              <h2 className="text-base font-semibold text-matte-text-primary">
                Top 5 ยานพาหนะที่ใช้งานหนักที่สุด
              </h2>
              <p className="mt-0.5 text-xs text-matte-text-secondary">
                แสดงจำนวนเที่ยว ระยะทางรวม และค่าซ่อมบำรุง
              </p>
              {data.topVehicles.length === 0 ? (
                <p className="mt-8 text-center text-xs text-matte-text-muted">ยังไม่มีข้อมูล</p>
              ) : (
                <ul className="mt-4 divide-y divide-matte-border">
                  {data.topVehicles.map((v, index) => (
                    <li key={v.vehicleId} className="flex items-center justify-between gap-3 py-3">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-matte-border bg-matte-elevated font-inter text-xs font-semibold tabular-nums text-matte-text-secondary">
                          {index + 1}
                        </span>
                        <div className="min-w-0">
                          <p className="flex items-center gap-1.5 truncate text-sm font-medium text-matte-text-primary">
                            <CarFront className="h-3.5 w-3.5 shrink-0 text-matte-text-muted" aria-hidden="true" />
                            <span className="truncate">{v.name}</span>
                          </p>
                          <p className="text-[11px] tabular-nums text-matte-text-muted">
                            {v.plateNumber} · {formatNumber(v.distanceKm)} กม. · ซ่อม {formatCurrency(v.maintenanceCost)}
                          </p>
                        </div>
                      </div>
                      <span className="shrink-0 rounded-full border border-matte-border bg-matte-canvas/60 px-2.5 py-1 font-inter text-xs font-semibold tabular-nums text-matte-text-primary">
                        {formatNumber(v.trips)} เที่ยว
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
