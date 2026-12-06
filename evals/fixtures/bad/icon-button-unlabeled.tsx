import { X } from "lucide-react";
export const Close = ({ onClose }) => (
  <Button variant="ghost" size="icon" onClick={() => onClose({ reason: "x" })}>
    <X className="h-4 w-4" />
  </Button>
);
