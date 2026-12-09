import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { safeStorage } from '../../utils/storage';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error caught by ErrorBoundary:', error, errorInfo);
  }

  private handleReset = () => {
    try {
      const keys = [
        'ktx_v2_tai_khoan',
        'ktx_v2_current_account_id',
        'ktx_v2_sinh_vien',
        'ktx_v2_doi_tuong_ut',
        'ktx_v2_minh_chung',
        'ktx_v2_dot_dang_ky',
        'ktx_v2_phong',
        'ktx_v2_giuong',
        'ktx_v2_don_dang_ky',
        'ktx_v2_hop_dong',
        'ktx_v2_don_gia_han',
        'ktx_v2_don_tra_phong',
        'ktx_v2_khoan_phi',
        'ktx_v2_hoa_don',
        'ktx_v2_sua_chua',
        'ktx_v2_bien_ban',
        'ktx_v2_thong_bao',
        'ktx_v2_cau_hinh_nhac',
        'ktx_v2_audit_logs',
      ];
      keys.forEach((k) => safeStorage.removeItem(k));
    } catch (e) {
      console.error(e);
    }
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white border border-slate-300 shadow-lg p-6 text-center space-y-4">
            <div className="w-12 h-12 bg-rose-100 text-rose-700 mx-auto flex items-center justify-center rounded-full">
              <AlertCircle className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Đã xảy ra sự cố hiển thị giao diện
              </h2>
              <p className="text-xs text-slate-600 mt-1">
                {this.state.error?.message || 'Lỗi không xác định trong quá trình render giao diện.'}
              </p>
            </div>
            <div className="flex gap-2 justify-center pt-2">
              <button
                onClick={() => window.location.reload()}
                className="px-4 py-2 bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 flex items-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Tải lại trang</span>
              </button>
              <button
                onClick={this.handleReset}
                className="px-4 py-2 border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-50"
              >
                Đặt lại dữ liệu mẫu
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
