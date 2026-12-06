import { LogoIcon } from "@/components/Logo";

export default function Loader() {
  return (
    <div className="ldr">
      <div className="ldr-wrap">
        <span className="ldr-ring" />
        <span className="ldr-logo"><LogoIcon size={44} /></span>
      </div>
    </div>
  );
}
