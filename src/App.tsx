import React, { useEffect, useState } from 'react';
import { AppTab } from './types/campaign';
import { AppProvider, useApp } from './lib/store';
import { LayoutShell } from './components/LayoutShell';
import { StudentDashboard } from './components/StudentDashboard';
import { CampaignSetupView } from './components/CampaignSetupView';
import { CampaignPlanView } from './components/CampaignPlanView';
import { ContentPlannerView } from './components/ContentPlannerView';
import { ClassFeedView } from './components/ClassFeedView';
import { AnalyticsSeoView } from './components/AnalyticsSeoView';
import { AiCoachView } from './components/AiCoachView';
import { VersionsReflectionView } from './components/VersionsReflectionView';
import { EvidenceReportView } from './components/EvidenceReportView';
import { TeacherHubView } from './components/TeacherHubView';
import { TutorialGuideView } from './components/TutorialGuideView';
import { DynamicStudentTour } from './components/DynamicStudentTour';
import { SupabaseAuthGate } from './components/SupabaseAuthGate';

const TOUR_STORAGE_KEY = 'campaign_studio_student_tour_seen_v1';

const CampaignStudioWorkspace: React.FC = () => {
  const { currentUser, activeCampaign } = useApp();
  const [activeTab, setActiveTab] = useState<AppTab>(
    currentUser.role === 'teacher' || currentUser.role === 'admin' ? 'teacher' : 'dashboard',
  );
  const [tourOpen, setTourOpen] = useState(false);

  useEffect(() => {
    const isStaff = currentUser.role === 'teacher' || currentUser.role === 'admin';
    setActiveTab(isStaff ? 'teacher' : 'dashboard');
    if (!isStaff) {
      try {
        if (!window.localStorage.getItem(TOUR_STORAGE_KEY)) {
          setTourOpen(true);
        }
      } catch {
        // Ignore storage restrictions
      }
    } else {
      setTourOpen(false);
    }
  }, [currentUser.id, currentUser.role]);

  const handleCloseTour = () => {
    setTourOpen(false);
    try {
      window.localStorage.setItem(TOUR_STORAGE_KEY, 'true');
    } catch {
      // Ignore storage restrictions
    }
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return <StudentDashboard onSelectTab={setActiveTab} onOpenTour={() => setTourOpen(true)} />;
      case 'setup':
        return <CampaignSetupView key={activeCampaign.id} />;
      case 'plan':
        return <CampaignPlanView key={activeCampaign.id} />;
      case 'planner':
        return <ContentPlannerView key={activeCampaign.id} />;
      case 'feed':
        return <ClassFeedView onSelectTab={setActiveTab} />;
      case 'analytics':
        return <AnalyticsSeoView key={activeCampaign.id} />;
      case 'coach':
        return <AiCoachView key={activeCampaign.id} />;
      case 'versions':
        return <VersionsReflectionView key={activeCampaign.id} />;
      case 'report':
        return <EvidenceReportView key={activeCampaign.id} />;
      case 'teacher':
        return <TeacherHubView onInspectCampaign={setActiveTab} />;
      case 'guide':
        return <TutorialGuideView onSelectTab={setActiveTab} />;
      default:
        return <StudentDashboard onSelectTab={setActiveTab} />;
    }
  };

  return (
    <LayoutShell
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      onOpenTour={() => setTourOpen(true)}
    >
      {renderContent()}
      <DynamicStudentTour
        open={tourOpen}
        onClose={handleCloseTour}
        onSelectTab={setActiveTab}
      />
    </LayoutShell>
  );
};

export function App() {
  return (
    <SupabaseAuthGate>
      <AppProvider>
        <CampaignStudioWorkspace />
      </AppProvider>
    </SupabaseAuthGate>
  );
}

export default App;
