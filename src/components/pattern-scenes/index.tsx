import styles from "./pattern-scenes.module.css";
import { ClickFix, CredentialStuffing, DeepfakeGiveaway, DoxxingSwatting, FakeCharity, PassTheCookie, PayrollChange, PoisonedDevTools } from "./scenes/web";
import { ContagiousInterview, FakeBooking, MarketplaceFakeBuyer, NewsHookPhishing, RomanceScam, VoiceCloneFamily } from "./scenes/chat";
import { FakeBankCall, MfaFatigue, SimSwap } from "./scenes/phone";
import { CouncilLetter, EmailBomb, FakeBossPayment, FakeInvestor, LeakedPasswordExtortion, StateSpearphishing } from "./scenes/mail";
import { PigButchering, QrParking, TaskScam, WalletDrainer } from "./scenes/apps";

/* Each pattern is drawn as the interface the scam arrives in, flat on a white 4:5 scene. */
const SCENES = {
  "contagious-interview": ContagiousInterview,
  "email-bomb-fake-it-support": EmailBomb,
  "pass-the-cookie": PassTheCookie,
  "fake-boss-payment": FakeBossPayment,
  "deepfake-crypto-giveaway": DeepfakeGiveaway,
  "state-spearphishing": StateSpearphishing,
  "wallet-drainer": WalletDrainer,
  "sim-swap": SimSwap,
  "pig-butchering": PigButchering,
  "romance-scam": RomanceScam,
  "task-scam": TaskScam,
  "fake-bank-call": FakeBankCall,
  "news-hook-phishing": NewsHookPhishing,
  "payroll-change": PayrollChange,
  "after-move-council-letter": CouncilLetter,
  "marketplace-fake-buyer": MarketplaceFakeBuyer,
  "fake-booking-or-visa": FakeBooking,
  "qr-code-phishing": QrParking,
  "mfa-fatigue": MfaFatigue,
  "credential-stuffing": CredentialStuffing,
  "voice-clone-family": VoiceCloneFamily,
  "doxxing-swatting": DoxxingSwatting,
  "leaked-password-extortion": LeakedPasswordExtortion,
  "fake-charity": FakeCharity,
  "clickfix-fake-captcha": ClickFix,
  "fake-investor-crypto-collateral": FakeInvestor,
  "poisoned-dev-tools": PoisonedDevTools,
} as const satisfies Record<string, () => React.ReactNode>;

export const SCENE_IDS = Object.keys(SCENES) as (keyof typeof SCENES)[];

export function PatternScene({ id }: { id: string }) {
  const Scene = SCENES[id as keyof typeof SCENES];
  return (
    <div className={styles.scene} role="img" aria-label={`Illustration of the ${id.replaceAll("-", " ")} scam pattern`}>
      <div className={styles.inner} aria-hidden="true">{Scene ? <Scene /> : null}</div>
    </div>
  );
}
