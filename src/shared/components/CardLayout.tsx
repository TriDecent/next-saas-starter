import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui';
import type { ReactNode } from 'react';

type CardLayoutProps = {
  title: string;
  description: string;
  children: ReactNode;
  contentClassName?: string;
  footer?: ReactNode;
};

export function CardLayout({
  title,
  description,
  children,
  contentClassName,
  footer,
}: CardLayoutProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className={contentClassName}>{children}</CardContent>
      {footer}
    </Card>
  );
}
