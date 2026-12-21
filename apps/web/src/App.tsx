import { Route, Routes } from "react-router-dom";

import { Layout } from "@/components/Layout";
import { CreatePage } from "@/pages/CreatePage";
import { DashboardPage } from "@/pages/DashboardPage";
import { DealPage } from "@/pages/DealPage";
import { DemoPage } from "@/pages/DemoPage";
import { HelpPage } from "@/pages/HelpPage";
import { LandingPage } from "@/pages/LandingPage";
import { NotFoundPage } from "@/pages/NotFoundPage";

export function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/create" element={<CreatePage />} />
        <Route path="/deal/:id" element={<DealPage />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/demo" element={<DemoPage />} />
        <Route path="/help" element={<HelpPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Layout>
  );
}
