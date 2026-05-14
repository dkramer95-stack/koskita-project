import { lazy, Suspense } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { LanguageProvider } from "@/i18n/LanguageContext";
import Index from "./pages/Index";

const Login = lazy(() => import("./pages/Login"));
const Signup = lazy(() => import("./pages/Signup"));
const UnitDetail = lazy(() => import("./pages/UnitDetail"));
const SearchPage = lazy(() => import("./pages/Search"));
const Saved = lazy(() => import("./pages/Saved"));
const Assistant = lazy(() => import("./pages/Assistant"));
const OwnerOverview = lazy(() => import("./pages/owner/OwnerOverview"));
const BuildingsList = lazy(() => import("./pages/owner/BuildingsList"));
const BuildingForm = lazy(() => import("./pages/owner/BuildingForm"));
const BuildingDetail = lazy(() => import("./pages/owner/BuildingDetail"));
const UnitForm = lazy(() => import("./pages/owner/UnitForm"));
const NotFound = lazy(() => import("./pages/NotFound"));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
      gcTime: 10 * 60 * 1000,
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

const PageFallback = () => (
  <div className="flex min-h-[60vh] items-center justify-center">
    <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent motion-reduce:animate-none" />
  </div>
);

const App = () => (
  <QueryClientProvider client={queryClient}>
    <HelmetProvider>
        <LanguageProvider>
          <TooltipProvider>
            <Toaster />
            <Sonner />
            <BrowserRouter>
              <Suspense fallback={<PageFallback />}>
                <Routes>
                  <Route path="/" element={<Index />} />
                  <Route path="/login" element={<Login />} />
                  <Route path="/search" element={<SearchPage />} />
                  <Route path="/saved" element={<Saved />} />
                  <Route path="/assistant" element={<Assistant />} />
                  <Route path="/signup" element={<Signup />} />
                  <Route path="/unit/:unitId" element={<UnitDetail />} />
                  {/* Owner dashboard */}
                  <Route path="/owner" element={<OwnerOverview />} />
                  <Route path="/owner/buildings" element={<BuildingsList />} />
                  <Route path="/owner/buildings/new" element={<BuildingForm />} />
                  <Route path="/owner/buildings/:buildingId" element={<BuildingDetail />} />
                  <Route path="/owner/buildings/:buildingId/edit" element={<BuildingForm />} />
                  <Route path="/owner/buildings/:buildingId/units/new" element={<UnitForm />} />
                  <Route path="/owner/buildings/:buildingId/units/:unitId" element={<UnitForm />} />
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </Suspense>
            </BrowserRouter>
          </TooltipProvider>
        </LanguageProvider>
    </HelmetProvider>
  </QueryClientProvider>
);

export default App;
