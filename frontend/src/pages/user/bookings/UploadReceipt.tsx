import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Upload, FileText, CheckCircle, AlertCircle, ArrowLeft, Loader2, Info } from 'lucide-react';
import { useBookings } from '../../../hooks/user/useBookings';
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from '../../../components/ui/Card';
import { Button } from '../../../components/ui/Button';
import { Toast } from '../../../components/ui/Toast';
import { Badge } from '../../../components/ui/Badge';
import { formatCurrency } from '../../../lib/utils';
import Navbar from '../../../components/layout/Navbar';
import Footer from '../../../components/layout/Footer';
import LoadingSpinner from '../../../components/common/LoadingSpinner';
import ErrorMessage from '../../../components/common/ErrorMessage';

const UploadReceipt: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const { bookingDetailQuery, uploadReceiptMutation } = useBookings();
  const { data: booking, isLoading } = bookingDetailQuery(id || '');

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      if (selectedFile.size > 5 * 1024 * 1024) {
        setToast({ message: 'File size too large (max 5MB)', type: 'error' });
        return;
      }
      
      const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png'];
      if (!allowedTypes.includes(selectedFile.type)) {
        setToast({ message: 'Invalid file type. Only PDF, JPG, and PNG are allowed.', type: 'error' });
        return;
      }

      setFile(selectedFile);
      if (selectedFile.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onloadend = () => setPreview(reader.result as string);
        reader.readAsDataURL(selectedFile);
      } else {
        setPreview(null);
      }
    }
  };

  const handleUpload = () => {
    if (!file || !id) return;

    uploadReceiptMutation.mutate(
      { id, file },
      {
        onSuccess: () => {
          setToast({ message: 'Receipt uploaded successfully! Waiting for admin verification.', type: 'success' });
          setTimeout(() => navigate(`/bookings/${id}`), 2000);
        },
        onError: (err: any) => {
          setToast({ message: err.response?.data?.detail || 'Upload failed', type: 'error' });
        },
      }
    );
  };

  if (isLoading) {
    return (
      <div className="flex min-h-screen flex-col bg-zinc-950">
        <Navbar />
        <div className="flex-grow flex items-center justify-center">
          <LoadingSpinner fullPage label="Loading booking details..." />
        </div>
        <Footer />
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="flex min-h-screen flex-col bg-zinc-950">
        <Navbar />
        <div className="flex-grow flex items-center justify-center">
          <ErrorMessage 
            fullPage 
            message="Booking not found" 
            onRetry={() => navigate('/bookings')} 
          />
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-zinc-950">
      <Navbar />
      
      <main className="container mx-auto flex-grow px-4 py-8">
        <div className="mx-auto max-w-2xl space-y-8">
      <Button 
        variant="ghost" 
        size="sm" 
        className="text-zinc-400 hover:text-white"
        onClick={() => navigate(`/bookings/${id}`)}
      >
        <ArrowLeft size={16} className="mr-2" /> Back to Booking
      </Button>

      <div className="space-y-2">
        <h1 className="text-3xl font-bold text-white">Upload Payment Receipt</h1>
        <p className="text-zinc-400">
          Please upload your proof of payment for <span className="text-indigo-400 font-semibold">{booking.event.name}</span>.
        </p>
      </div>

      <div className="grid gap-8 md:grid-cols-3">
        <Card className="md:col-span-2 border-zinc-800 bg-zinc-900 shadow-xl">
          <CardHeader>
            <CardTitle className="text-lg">Payment Proof</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              <div 
                className={`relative flex h-64 w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed transition-all ${
                  file ? 'border-indigo-500/50 bg-indigo-500/5' : 'border-zinc-800 bg-zinc-950 hover:border-zinc-700'
                }`}
              >
                <input
                  type="file"
                  className="absolute inset-0 z-10 cursor-pointer opacity-0"
                  onChange={handleFileChange}
                  accept=".pdf,.jpg,.jpeg,.png"
                />
                
                {preview ? (
                  <img src={preview} alt="Preview" className="h-full w-full rounded-xl object-contain p-2" />
                ) : file ? (
                  <div className="flex flex-col items-center space-y-2">
                    <FileText size={48} className="text-indigo-500" />
                    <p className="text-sm font-medium text-zinc-200">{file.name}</p>
                    <p className="text-xs text-zinc-500">{(file.size / (1024 * 1024)).toFixed(2)} MB</p>
                  </div>
                ) : (
                  <div className="flex flex-col items-center space-y-4 text-center px-4">
                    <div className="rounded-full bg-zinc-900 p-4 text-zinc-500">
                      <Upload size={32} />
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-zinc-200">Click or drag to upload</p>
                      <p className="text-xs text-zinc-500">PDF, JPG, or PNG (Max 5MB)</p>
                    </div>
                  </div>
                )}
              </div>

              {file && (
                <Button 
                  className="w-full" 
                  onClick={handleUpload}
                  isLoading={uploadReceiptMutation.isPending}
                >
                  Confirm and Upload
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card className="border-zinc-800 bg-zinc-900/50">
            <CardHeader>
              <CardTitle className="text-sm uppercase tracking-wider text-zinc-500">Order Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex justify-between text-sm">
                <span className="text-zinc-400">Total Amount</span>
                <span className="font-bold text-white">{formatCurrency(booking.total_price)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-zinc-400">Booking ID</span>
                <span className="font-mono text-zinc-300">#{booking.id}</span>
              </div>
              <Badge variant="warning" className="w-full justify-center">
                Waiting for Payment
              </Badge>
            </CardContent>
          </Card>

          <div className="flex items-start space-x-3 rounded-xl bg-indigo-500/10 p-4 text-indigo-400">
            <Info size={20} className="flex-shrink-0 mt-0.5" />
            <p className="text-xs leading-relaxed">
              Admin will verify your receipt within 24 hours. Once verified, your tickets will be issued 
              and sent to your email.
            </p>
          </div>
        </div>
      </div>

      {toast && (
        <Toast 
          message={toast.message} 
          type={toast.type} 
          onClose={() => setToast(null)} 
        />
      )}
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default UploadReceipt;
