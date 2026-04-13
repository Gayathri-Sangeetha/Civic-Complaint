import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { MapPin, CheckCircle, ShieldAlert } from "lucide-react";
import { useAuth } from "@/lib/auth";

export default function Home() {
  const { user } = useAuth();

  return (
    <div className="flex-1">
      {/* Hero Section */}
      <section className="py-20 md:py-32 bg-primary/5 text-center px-4">
        <div className="max-w-3xl mx-auto space-y-6">
          <h1 className="text-4xl md:text-6xl font-bold tracking-tight text-foreground">
            Report civic issues. <br className="hidden md:inline" />
            <span className="text-primary">Improve your city.</span>
          </h1>
          <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto">
            A simple, trustworthy way to submit non-emergency issues like potholes, broken streetlights, and graffiti directly to your local municipality.
          </p>
          <div className="pt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
            {user ? (
              <Link href={user.role === "admin" ? "/admin" : "/dashboard"}>
                <Button size="lg" className="rounded-full px-8 h-12 text-base">
                  Go to Dashboard
                </Button>
              </Link>
            ) : (
              <>
                <Link href="/signup">
                  <Button size="lg" className="rounded-full px-8 h-12 text-base w-full sm:w-auto">
                    Report an Issue
                  </Button>
                </Link>
                <Link href="/login">
                  <Button variant="outline" size="lg" className="rounded-full px-8 h-12 text-base w-full sm:w-auto bg-white">
                    Log in
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 px-4">
        <div className="max-w-5xl mx-auto">
          <div className="grid md:grid-cols-3 gap-8">
            <div className="bg-card border p-6 rounded-2xl space-y-4 shadow-sm">
              <div className="h-12 w-12 bg-primary/10 rounded-xl flex items-center justify-center text-primary">
                <MapPin className="h-6 w-6" />
              </div>
              <h3 className="text-xl font-semibold">Easy Reporting</h3>
              <p className="text-muted-foreground">
                Submit complaints with a location and description in just a few clicks. No complex forms.
              </p>
            </div>
            
            <div className="bg-card border p-6 rounded-2xl space-y-4 shadow-sm">
              <div className="h-12 w-12 bg-primary/10 rounded-xl flex items-center justify-center text-primary">
                <ShieldAlert className="h-6 w-6" />
              </div>
              <h3 className="text-xl font-semibold">Direct Routing</h3>
              <p className="text-muted-foreground">
                Your complaints are routed directly to the municipal staff who can fix them.
              </p>
            </div>
            
            <div className="bg-card border p-6 rounded-2xl space-y-4 shadow-sm">
              <div className="h-12 w-12 bg-primary/10 rounded-xl flex items-center justify-center text-primary">
                <CheckCircle className="h-6 w-6" />
              </div>
              <h3 className="text-xl font-semibold">Track Progress</h3>
              <p className="text-muted-foreground">
                Get updates when your issue goes from submitted, to in-progress, and finally resolved.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
