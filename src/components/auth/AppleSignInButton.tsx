import { Button } from "@/components/ui/button";
import appleLogoBlack from "@/assets/apple-sign-in-black.svg";
import { useI18n } from "@/lib/i18n";

export function AppleSignInButton({
  disabled,
  onClick,
}: {
  disabled?: boolean;
  onClick: () => void;
}) {
  const { t } = useI18n();
  return (
    <Button
      type="button"
      className="apple-sign-in-button w-full"
      disabled={disabled}
      onClick={onClick}
    >
      <img className="apple-sign-in-logo-black" src={appleLogoBlack} alt="" aria-hidden="true" />
      <span>{t("auth.apple")}</span>
    </Button>
  );
}
