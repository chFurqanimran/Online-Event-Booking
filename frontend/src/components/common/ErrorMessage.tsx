import React from 'react';
import { AlertCircle, RefreshCcw } from 'lucide-react';
import { Button } from '../ui/Button';
import { cn } from '../../lib/utils';

interface ErrorMessageProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  className?: string;
  fullPage?: boolean;
}

const ErrorMessage: React.FC<ErrorMessageProps> = ({ 
  title = "Something went wrong", 
  message, 
  onRetry, 
  className,
  fullPage = false
}) => {
  const content = (
    <div className={cn(
      "flex flex-col items-center justify-center p-8 text-center rounded-xl bg-rose-500/10 border border-rose-500/20",
      className
    )}>
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-rose-500/20 text-rose-500 mb-4">
        <AlertCircle size={24} />
      </div>
      <h3 className="text-xl font-bold text-rose-100 mb-2">{title}</h3>
      <p className="text-rose-200/70 max-w-md mb-6">{message}</p>
      
      {onRetry && (
        <Button 
          onClick={onRetry} 
          variant="outline" 
          className="border-rose-500/30 hover:bg-rose-500/10 text-rose-200"
        >
          <RefreshCcw className="mr-2 h-4 w-4" />
          Try Again
        </Button>
      )}
    </div>
  );

  if (fullPage) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center p-4">
        {content}
      </div>
    );
  }

  return content;
};

export default ErrorMessage;
