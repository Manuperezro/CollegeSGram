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
import { SupabaseAuthGate } from './components/SupabaseAuthGate';

const CampaignStudioWorkspace: React.FC = () => {
  const { currentUser, activeCampaign } = useApp();
  const [activeTab, setActiveTab] = useState<AppTab>(
    currentUser.role === 'teacher' || currentUser.role === 'admin' ? 'teacher' : 'dashboard',
  );

  useEffect(() => {
    setActiveTab(currentUser.role === 'teacher' || currentUser.role === 'admin' ? 'teacher' : 'dashboard');
  }, [currentUser.id, currentUser.role]);

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return <StudentDashboard onSelectTab={setActiveTab} />;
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
    <LayoutShell activeTab={activeTab} onSelectTab={setActiveTab}>
      {renderContent()}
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
