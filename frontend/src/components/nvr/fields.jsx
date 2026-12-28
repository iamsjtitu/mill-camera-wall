import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const BRANDS = [
  ["auto", "Apne aap pehchanein"],
  ["dahua", "CP Plus / Dahua"],
  ["tapo", "TP-Link VIGI / Tapo"],
  ["hikvision", "Hikvision"],
  ["uniview", "Uniview"],
  ["xmeye", "XMeye (aam DVR)"],
  ["manual", "Manual RTSP link"],
];

export const Field = ({ label, id, value, onChange, className = "", type, ...props }) => {
  const [visible, setVisible] = useState(false);
  const secret = type === "password";
  return (
    <div className={`space-y-1 ${className}`}>
      <Label htmlFor={id} className="text-xs text-muted-foreground">{label}</Label>
      <div className="relative">
        <Input id={id} data-testid={id} value={value ?? ""} onChange={(e) => onChange(e.target.value)}
          type={secret && visible ? "text" : type} className={secret ? "pr-10" : ""} {...props} />
        {secret && (
          <button type="button" onClick={() => setVisible((v) => !v)} data-testid={`${id}-toggle`}
            title={visible ? "Password chhupayein" : "Password dekhein"}
            className="absolute inset-y-0 right-0 px-3 text-muted-foreground hover:text-primary">
            {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        )}
      </div>
    </div>
  );
};

export const BrandSelect = ({ value, onChange, testId, brands = BRANDS }) => (
  <div className="space-y-1">
    <Label className="text-xs text-muted-foreground">Camera company</Label>
    <select value={value} onChange={(e) => onChange(e.target.value)} data-testid={testId}
      className="h-9 w-full rounded-md border border-input bg-popover px-3 text-sm">
      {brands.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
    </select>
  </div>
);

export const addedText = ({ added, updated = 0, skipped = 0 }) => [
  `${added} camera jud gaye`,
  updated && `${updated} ka password update hua`,
  skipped && `${skipped} pehle se the`,
].filter(Boolean).join(", ");
