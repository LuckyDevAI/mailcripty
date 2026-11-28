import { Button } from "@/components/ui/button";
import appleLogoBlack from "@/assets/apple-sign-in-black.svg";
import appleLogoWhite from "@/assets/apple-sign-in-white.svg";

export function AppleSignInButton({
  disabled,
  onClick,
}: {
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <Button
      type="button"
      className="apple-sign-in-button w-full"
      disabled={disabled}
      onClick={onClick}
      aria-label="Continue with Apple"
    >
      <img className="apple-sign-in-logo-black" src={appleLogoBlack} alt="" aria-hidden="true" />
      <img className="apple-sign-in-logo-white" src={appleLogoWhite} alt="" aria-hidden="true" />
      <span>Continue with Apple</span>
    </Button>
  );
}
