import { type ReactNode } from 'react';
import { ClerkProvider, SignIn, SignUp, useAuth } from '@clerk/react';
import { publishableKeyFromHost } from '@clerk/react/internal';
import { shadcn } from '@clerk/themes';
import { Redirect, Route, Switch, useLocation } from 'wouter';
import { Lock } from 'lucide-react';

const clerkPubKey = publishableKeyFromHost(
  window.location.hostname,
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY,
);

const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;

const basePath = import.meta.env.BASE_URL.replace(/\/$/, '');

function stripBase(path: string): string {
  return basePath && path.startsWith(basePath) ? path.slice(basePath.length) || '/' : path;
}

if (!clerkPubKey) {
  throw new Error('Missing VITE_CLERK_PUBLISHABLE_KEY in .env file');
}

const ink = 'hsl(210 38% 16%)';
const clerkAppearance = {
  theme: shadcn,
  cssLayerName: 'clerk',
  options: {
    logoPlacement: 'inside' as const,
    logoLinkUrl: basePath || '/',
    logoImageUrl: `${window.location.origin}${basePath}/logo.svg`,
  },
  variables: {
    colorPrimary: 'hsl(208 52% 26%)',
    colorForeground: ink,
    colorMutedForeground: 'hsl(212 14% 38%)',
    colorDanger: 'hsl(356 58% 46%)',
    colorBackground: 'hsl(44 60% 98%)',
    colorInput: 'hsl(44 60% 99%)',
    colorInputForeground: ink,
    colorNeutral: ink,
    fontFamily: "'DM Sans', system-ui, sans-serif",
    borderRadius: '0.6rem',
  },
  elements: {
    rootBox: 'w-full flex justify-center',
    cardBox: 'bg-[hsl(44_60%_98%)] rounded-2xl w-[420px] max-w-full overflow-hidden border border-[hsl(38_26%_85%)] shadow-[0_20px_40px_-16px_hsl(210_40%_20%/0.22)]',
    card: '!shadow-none !border-0 !bg-transparent !rounded-none',
    footer: '!shadow-none !border-0 !bg-transparent !rounded-none',
    headerTitle: 'font-display italic font-medium text-2xl text-[hsl(210_38%_16%)]',
    headerSubtitle: 'text-[hsl(212_14%_38%)]',
    socialButtonsBlockButtonText: 'text-[hsl(210_38%_16%)] font-medium',
    formFieldLabel: 'text-[hsl(210_38%_16%)] font-medium',
    footerActionLink: 'text-[hsl(208_52%_26%)] font-semibold underline-offset-4 hover:underline',
    footerActionText: 'text-[hsl(212_14%_38%)]',
    dividerText: 'text-[hsl(212_14%_38%)]',
    identityPreviewEditButton: 'text-[hsl(208_52%_26%)]',
    formFieldSuccessText: 'text-[hsl(160_26%_30%)]',
    alertText: 'text-[hsl(356_50%_30%)]',
    logoBox: 'h-12 justify-center',
    logoImage: 'h-12 w-12',
    socialButtonsBlockButton: 'bg-[hsl(44_60%_99%)] border border-[hsl(38_22%_76%)]',
    formButtonPrimary: 'bg-[hsl(208_52%_26%)] text-[hsl(44_60%_97%)] hover:bg-[hsl(208_52%_22%)]',
    formFieldInput: 'bg-[hsl(44_60%_99%)] border border-[hsl(38_22%_76%)] text-[hsl(210_38%_16%)]',
    footerAction: 'justify-center',
    dividerLine: 'bg-[hsl(38_24%_82%)]',
    alert: 'bg-[hsl(356_60%_96%)] border border-[hsl(356_58%_46%/0.3)]',
    otpCodeFieldInput: 'border border-[hsl(38_22%_76%)] text-[hsl(210_38%_16%)]',
    formFieldRow: 'gap-3',
    main: 'gap-5',
  },
};

function AuthFrame({ eyebrow, title, line, children }: { eyebrow: string; title: string; line: string; children: ReactNode }) {
  return (
    <div className="ruled flex min-h-[100dvh] flex-col bg-background md:flex-row">
      <section className="margin-line relative flex flex-col justify-between gap-8 px-8 py-10 md:w-[44%] md:px-14 md:py-16">
        <div className="rise flex items-baseline gap-2">
          <span className="font-display text-[1.9rem] font-medium italic leading-none tracking-tight text-primary">Margin</span>
          <span className="h-5 w-px translate-y-1 bg-[hsl(var(--margin-red))]" aria-hidden />
        </div>
        <div className="rise max-w-md" style={{ animationDelay: '80ms' }}>
          <p className="eyebrow">{eyebrow}</p>
          <h1 className="mt-3 font-display text-4xl font-medium leading-[1.1] tracking-tight text-foreground md:text-5xl">{title}</h1>
          <p className="quote mt-6 text-[1.05rem] leading-relaxed text-foreground/80">{line}</p>
        </div>
        <p data-testid="text-privacy-note" className="rise flex max-w-sm items-start gap-2 text-xs leading-relaxed text-muted-foreground" style={{ animationDelay: '160ms' }}>
          <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          Your notebook is private to your account. Signed-out visitors cannot view any notes, sources or study guides.
        </p>
      </section>
      <section className="flex flex-1 items-center justify-center px-4 pb-16 md:py-16">
        <div className="pop w-full">{children}</div>
      </section>
    </div>
  );
}

function SignInPage() {
  return (
    <AuthFrame eyebrow="Private notebook" title="Pick up where your notes left off." line="Source-grounded study guides for AI engineering, kept in your own margin.">
      <SignIn routing="path" path={`${basePath}/sign-in`} signUpUrl={`${basePath}/sign-up`} fallbackRedirectUrl={basePath || '/'} />
    </AuthFrame>
  );
}

function SignUpPage() {
  return (
    <AuthFrame eyebrow="New notebook" title="Start a notebook that is only yours." line="Bring your sources. Margin turns them into study guides that cite where every idea came from.">
      <SignUp routing="path" path={`${basePath}/sign-up`} signInUrl={`${basePath}/sign-in`} fallbackRedirectUrl={basePath || '/'} />
    </AuthFrame>
  );
}

function Loading() {
  return (
    <div data-testid="status-auth-loading" className="ruled flex min-h-[100dvh] items-center justify-center bg-background" aria-busy="true">
      <div className="flex flex-col items-center gap-4">
        <span className="font-display text-3xl font-medium italic text-primary animate-pulse">Margin</span>
        <div className="meter w-32"><span className="animate-pulse" /></div>
        <span className="sr-only">Opening your notebook</span>
      </div>
    </div>
  );
}

function Gate({ children }: { children: ReactNode }) {
  const { isLoaded, isSignedIn, userId } = useAuth();
  if (!isLoaded) return <Loading />;
  if (!isSignedIn) {
    return (
      <Switch>
        <Route path="/sign-in/*?" component={SignInPage} />
        <Route path="/sign-up/*?" component={SignUpPage} />
        <Route><Redirect to="/sign-in" replace /></Route>
      </Switch>
    );
  }
  return (
    <Switch>
      <Route path="/sign-in/*?"><Redirect to="/" replace /></Route>
      <Route path="/sign-up/*?"><Redirect to="/" replace /></Route>
      <Route><div key={userId} className="contents">{children}</div></Route>
    </Switch>
  );
}

export function AuthBoundary({ children }: { children: ReactNode }) {
  const [, setLocation] = useLocation();
  return (
    <ClerkProvider
      publishableKey={clerkPubKey}
      proxyUrl={clerkProxyUrl}
      appearance={clerkAppearance}
      signInUrl={`${basePath}/sign-in`}
      signUpUrl={`${basePath}/sign-up`}
      signInFallbackRedirectUrl={basePath || '/'}
      signUpFallbackRedirectUrl={basePath || '/'}
      afterSignOutUrl={`${basePath}/sign-in`}
      localization={{
        signIn: { start: { title: 'Open your notebook', subtitle: 'Sign in to see your sources and study guides' } },
        signUp: { start: { title: 'Create your notebook', subtitle: 'A private account for your study notes' } },
      }}
      routerPush={(to) => setLocation(stripBase(to))}
      routerReplace={(to) => setLocation(stripBase(to), { replace: true })}
    >
      <Gate>{children}</Gate>
    </ClerkProvider>
  );
}
