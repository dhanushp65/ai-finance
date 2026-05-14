import React from "react";
import { Button } from "./ui/button";
import { PenBox, LayoutDashboard, Landmark, History } from "lucide-react";
import Link from "next/link";
import { SignedIn, SignedOut, SignInButton, UserButton } from "@clerk/nextjs";
import { checkUser } from "@/lib/checkUser";
import { CurrencySelector } from "./currency-selector";
import { LanguageSelector } from "./language-selector";
import { TText } from "./t-text";

const Header = async () => {
  await checkUser();

  return (
    <header className="fixed top-0 w-full bg-white/80 backdrop-blur-md z-50 border-b">
      <nav className="container mx-auto px-4 py-4 flex items-center justify-between">
        <Link href="/">
          <div className="flex items-center gap-2">
            <div className="rounded-lg bg-emerald-500/15 p-2 text-emerald-600">
              <Landmark size={20} />
            </div>
            <div className="text-lg font-bold tracking-tight text-slate-800">
              FinTrack
            </div>
          </div>
        </Link>

        {/* Navigation Links - Different for signed in/out users */}
        <div className="hidden md:flex items-center space-x-8">
          <SignedOut>
            <a href="#features" className="text-gray-600 hover:text-blue-600">
              <TText k="nav_features" fallback="Features" />
            </a>
            <a
              href="#testimonials"
              className="text-gray-600 hover:text-blue-600"
            >
              <TText k="nav_testimonials" fallback="Testimonials" />
            </a>
          </SignedOut>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center space-x-2">
          <LanguageSelector />
          <SignedIn>
            <CurrencySelector />
            <Link
              href="/dashboard"
              className="text-gray-600 hover:text-blue-600 flex items-center gap-2"
            >
              <Button variant="outline">
                <LayoutDashboard size={18} />
                <span className="hidden md:inline">
                  <TText k="nav_dashboard" fallback="Dashboard" />
                </span>
              </Button>
            </Link>
            <Link
              href="/auto-history"
              className="text-gray-600 hover:text-purple-600 flex items-center gap-2"
            >
              <Button variant="outline">
                <History size={18} />
                <span className="hidden md:inline">
                  <TText k="auto_history" fallback="Auto History" />
                </span>
              </Button>
            </Link>
            <a href="/transaction/create">
              <Button className="flex items-center gap-2">
                <PenBox size={18} />
                <span className="hidden md:inline">
                  <TText k="add_transaction" fallback="Add Transaction" />
                </span>
              </Button>
            </a>
          </SignedIn>
          <SignedOut>
            <SignInButton forceRedirectUrl="/dashboard">
              <Button variant="outline">
                <TText k="login" fallback="Login" />
              </Button>
            </SignInButton>
          </SignedOut>
          <SignedIn>
            <UserButton
              appearance={{
                elements: {
                  avatarBox: "w-10 h-10",
                },
              }}
            />
          </SignedIn>
        </div>
      </nav>
    </header>
  );
};

export default Header;
