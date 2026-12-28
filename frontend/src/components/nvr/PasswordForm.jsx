import { useState } from "react";
import { api } from "@/api";
import { Button } from "@/components/ui/button";
import { Field } from "./fields";

export default function PasswordForm({ act }) {
  const [oldPw, setOldPw] = useState("");
  const [newPw, setNewPw] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    if (await act(() => api.changePassword(oldPw, newPw), "Password badal gaya")) {
      setOldPw("");
      setNewPw("");
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <h3 className="font-semibold">Password badlein</h3>
      <Field label="Purana password" id="old-password-input" type="password" value={oldPw} onChange={setOldPw} required />
      <Field label="Naya password" id="new-password-input" type="password" value={newPw} onChange={setNewPw} required />
      <Button type="submit" variant="outline" data-testid="change-password-button">Password badlein</Button>
    </form>
  );
}
