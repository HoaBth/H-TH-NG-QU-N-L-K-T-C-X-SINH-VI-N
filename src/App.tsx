import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { DormProvider, useDorm } from './context/DormContext';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { TopNavBar } from './components/layout/TopNavBar';
import { Sidebar } from './components/layout/Sidebar';
import { LoginPage } from './components/auth/LoginPage';
import { ChangePasswordView } from './components/auth/ChangePasswordView';
import { SimulatedPaymentGateway } from './components/payment/SimulatedPaymentGateway';
import {
  GatewayReturnFeedback,
  SimulatedGatewaySession,
  clearGatewayUrl,
  getGatewaySessionIdFromUrl,
  loadGatewaySession,
  pushGatewayUrl,
  saveGatewaySession,
} from './utils/simulatedGateway';
import { getStudentCode } from './utils/format';

// Cổng Quản lý KTX
import { AdminOverview } from './components/admin/AdminOverview';
import { AccountProvisioning } from './components/admin/AccountProvisioning';
import { StudentAccountManager } from './components/admin/StudentAccountManager';
import { PriorityProofReview } from './components/admin/PriorityProofReview';
import { RoomBedManager } from './components/admin/RoomBedManager';
import { PeriodPriorityConfig } from './components/admin/PeriodPriorityConfig';
import { ApplicationApproval } from './components/admin/ApplicationApproval';
import { RoomAllocation } from './components/admin/RoomAllocation';
import { ContractManager } from './components/admin/ContractManager';
import { CheckoutManager } from './components/admin/CheckoutManager';
import { FeeInvoiceManager } from './components/admin/FeeInvoiceManager';
import { RepairTicketManager } from './components/admin/RepairTicketManager';
import { ViolationManager } from './components/admin/ViolationManager';
import { NotificationManager } from './components/admin/NotificationManager';
import { StatisticsReports } from './components/admin/StatisticsReports';

// Cổng Sinh viên
import { StudentDashboard } from './components/student/StudentDashboard';
import { StudentProfilePriority } from './components/student/StudentProfilePriority';
import { StudentRegistration } from './components/student/StudentRegistration';
import { StudentContractRenewal } from './components/student/StudentContractRenewal';
import { StudentBillingPayment } from './components/student/StudentBillingPayment';
import { StudentRepairTickets } from './components/student/StudentRepairTickets';
import { StudentNotificationsViolations } from './components/student/StudentNotificationsViolations';

const PortalRouter: React.FC = () => {
  const { currentUser, isAuthenticated } = useAuth();
  const { hopDongs, donDangKys, payInvoices } = useDorm();
  const [activeView, setActiveView] = useState<string>('admin-overview');
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  const [gatewaySession, setGatewaySession] = useState<SimulatedGatewaySession | null>(() => {
    const urlSessionId = getGatewaySessionIdFromUrl();
    const stored = loadGatewaySession();
    if (urlSessionId && stored && stored.sessionId === urlSessionId) {
      return stored;
    }
    return null;
  });
  const [gatewayFeedback, setGatewayFeedback] = useState<GatewayReturnFeedback | null>(null);

  useEffect(() => {
    const handlePopState = () => {
      const urlSessionId = getGatewaySessionIdFromUrl();
      if (!urlSessionId) {
        setGatewaySession(null);
        return;
      }
      const stored = loadGatewaySession();
      if (stored && stored.sessionId === urlSessionId) {
        setGatewaySession(stored);
      } else {
        setGatewaySession(null);
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    if (!currentUser) {
      if (gatewaySession) {
        saveGatewaySession(null);
        clearGatewayUrl();
        setGatewaySession(null);
      }
      return;
    }
    if (currentUser.phaiDoiMatKhau) {
      setActiveView('change-password');
      return;
    }
    if (currentUser.vaiTro === 'Quản lý KTX') {
      if (gatewaySession && !gatewaySession.isAdminTestMode) {
        saveGatewaySession(null);
        clearGatewayUrl();
        setGatewaySession(null);
      }
      if (!activeView.startsWith('admin-') && activeView !== 'change-password') {
        setActiveView('admin-overview');
      }
    } else {
      if (gatewaySession && gatewaySession.isAdminTestMode) {
        saveGatewaySession(null);
        clearGatewayUrl();
        setGatewaySession(null);
      }
      if (!activeView.startsWith('sv-') && activeView !== 'change-password') {
        setActiveView('sv-overview');
      }
    }
  }, [currentUser?.idTaiKhoan, currentUser?.vaiTro, currentUser?.phaiDoiMatKhau]);

  if (!isAuthenticated || !currentUser) {
    return (
      <LoginPage onForceChangePassword={() => setActiveView('change-password')} />
    );
  }

  const isAdmin = currentUser.vaiTro === 'Quản lý KTX';

  const handleStartPaymentGateway = (session: SimulatedGatewaySession) => {
    setGatewayFeedback(null);
    saveGatewaySession(session);
    pushGatewayUrl(session.sessionId);
    setGatewaySession(session);
  };

  const handleUpdateGatewaySession = (next: SimulatedGatewaySession) => {
    saveGatewaySession(next);
    setGatewaySession(next);
  };

  const handleCompleteGatewaySuccess = ({
    session,
    detailedMethod,
    transactionId,
  }: {
    session: SimulatedGatewaySession;
    detailedMethod: string;
    transactionId: string;
  }) => {
    if (session.syncedToDorm || session.status !== 'PENDING') {
      return {
        success: false,
        message: 'Giao dịch đã được ghi nhận trước đó, không thể thanh toán trùng.',
      };
    }
    if (session.isSyntheticTestOrder) {
      return {
        success: true,
        receiptCode: `BN-TEST-${Date.now().toString().slice(-4)}`,
        paidAt: new Date().toLocaleString('vi-VN'),
      };
    }
    const res = payInvoices(session.maHoaDons, detailedMethod, transactionId);
    return {
      success: res.success,
      message: res.message,
      receiptCode: res.data?.receiptCode,
      paidAt: res.data?.paidAt,
    };
  };

  const handleReturnFromGateway = (feedback?: GatewayReturnFeedback) => {
    const wasAdminTest = Boolean(gatewaySession?.isAdminTestMode);
    saveGatewaySession(null);
    clearGatewayUrl();
    setGatewaySession(null);
    if (feedback) {
      setGatewayFeedback(feedback);
    }
    setActiveView(wasAdminTest || isAdmin ? 'admin-fees' : 'sv-billing');
  };

  const svCode = getStudentCode(currentUser);

  // Render standalone Simulated Payment Gateway page when active
  const canRenderStudentGateway =
    !isAdmin &&
    gatewaySession &&
    !gatewaySession.isAdminTestMode &&
    gatewaySession.maSV === svCode;
  const canRenderAdminTestGateway =
    isAdmin && gatewaySession && Boolean(gatewaySession.isAdminTestMode);

  if (gatewaySession && (canRenderStudentGateway || canRenderAdminTestGateway)) {
    return (
      <SimulatedPaymentGateway
        session={gatewaySession}
        allowAdminTestControls={Boolean(canRenderAdminTestGateway)}
        onUpdateSession={handleUpdateGatewaySession}
        onCompleteSuccess={handleCompleteGatewaySuccess}
        onReturnToPortal={handleReturnFromGateway}
      />
    );
  }

  const isAllocatedAwaitingPayment =
    !isAdmin &&
    !hopDongs.some((h) => h.maSV === svCode && h.trangThai === 'Hiệu lực') &&
    donDangKys.some(
      (d) =>
        d.maSV === svCode &&
        d.trangThai === 'Đã xếp phòng' &&
        d.trangThaiXacNhanPhong !== 'Đã hủy do quá hạn' &&
        d.trangThaiXacNhanPhong !== 'Đã xác nhận giữ phòng'
    );

  const billingElement = (
    <StudentBillingPayment
      onStartPaymentGateway={handleStartPaymentGateway}
      externalBanner={gatewayFeedback}
      onClearExternalBanner={() => setGatewayFeedback(null)}
    />
  );

  const renderMainContent = () => {
    if (activeView === 'change-password') {
      return <ChangePasswordView />;
    }

    if (isAdmin) {
      switch (activeView) {
        case 'admin-provision':
          return <AccountProvisioning />;
        case 'admin-accounts':
          return <StudentAccountManager />;
        case 'admin-proofs':
          return <PriorityProofReview />;
        case 'admin-rooms':
          return <RoomBedManager />;
        case 'admin-periods':
          return <PeriodPriorityConfig />;
        case 'admin-applications':
          return <ApplicationApproval />;
        case 'admin-allocation':
          return <RoomAllocation />;
        case 'admin-contracts':
          return <ContractManager />;
        case 'admin-checkout':
          return <CheckoutManager />;
        case 'admin-fees':
          return (
            <FeeInvoiceManager
              onStartAdminGatewayTest={handleStartPaymentGateway}
              externalBanner={gatewayFeedback}
              onClearExternalBanner={() => setGatewayFeedback(null)}
            />
          );
        case 'admin-repairs':
          return <RepairTicketManager />;
        case 'admin-violations':
          return <ViolationManager />;
        case 'admin-notifications':
          return <NotificationManager />;
        case 'admin-reports':
          return <StatisticsReports />;
        case 'admin-overview':
        default:
          return <AdminOverview onNavigate={setActiveView} />;
      }
    }

    switch (activeView) {
      case 'sv-profile':
        return <StudentProfilePriority />;
      case 'sv-register':
        return <StudentRegistration onNavigate={setActiveView} />;
      case 'sv-contract':
        return isAllocatedAwaitingPayment ? (
          billingElement
        ) : (
          <StudentContractRenewal onNavigate={setActiveView} />
        );
      case 'sv-billing':
        return billingElement;
      case 'sv-repairs':
        return isAllocatedAwaitingPayment ? (
          <StudentDashboard onNavigate={setActiveView} />
        ) : (
          <StudentRepairTickets />
        );
      case 'sv-notifications':
        return <StudentNotificationsViolations />;
      case 'sv-overview':
      default:
        return <StudentDashboard onNavigate={setActiveView} />;
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F6FA] flex flex-col text-slate-900">
      <TopNavBar
        onToggleMobileMenu={() => setIsMobileOpen(true)}
        onNavigateNotifications={() =>
          setActiveView(isAdmin ? 'admin-notifications' : 'sv-notifications')
        }
      />
      <div className="flex-1 flex min-h-0">
        <Sidebar
          activeView={activeView}
          onSelectView={setActiveView}
          isMobileOpen={isMobileOpen}
          onCloseMobile={() => setIsMobileOpen(false)}
        />
        <main className="flex-1 p-4 sm:p-6 overflow-x-hidden">
          <div className="max-w-7xl mx-auto">{renderMainContent()}</div>
        </main>
      </div>
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <DormProvider>
          <PortalRouter />
        </DormProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
