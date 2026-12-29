import logo from "../assets/logo.png";

export default function Logo({ className = "h-10" }: { className?: string }) {
  return <img src={logo} alt="HidabCare" className={`w-auto ${className}`} />;
}
