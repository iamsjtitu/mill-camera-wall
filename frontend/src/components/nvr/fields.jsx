import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const BRANDS = [
  ["hikvision", "Hikvision"],
  ["dahua", "CP Plus / Dahua"],
  ["uniview", "Uniview"],
  ["tapo", "TP-Link Tapo"],
  ["xmeye", "XMeye (aam DVR)"],
  ["manual", "Manual RTSP link"],
];

export const Field = ({ label, id, value, onChange, className = "", ...props }) => (
  <div className={`space-y-1 ${className}`}>
    <Label htmlFor={id} className="text-xs text-muted-foreground">{label}</Label>
    <Input id={id} data-testid={id} value={value ?? ""} onChange={(e) => onChange(e.target.value)} {...props} />
  </div>
);

export const BrandSelect = ({ value, onChange, testId, brands = BRANDS }) => (
  <div className="space-y-1">
    <Label className="text-xs text-muted-foreground">Camera company</Label>
    <select value={value} onChange={(e) => onChange(e.target.value)} data-testid={testId}
      className="h-9 w-full rounded-md border border-input bg-popover px-3 text-sm">
      {brands.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
    </select>
  </div>
);
