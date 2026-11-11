/**
 * Типы ответов MCP-сервера. Повторяют JSON, который отдают ресурсы
 * repair://orders, repair://orders/{ref}, repair://services и repair://masters.
 */

export type OrderStatus =
  | "accepted"
  | "diagnostics"
  | "waiting_parts"
  | "repair"
  | "ready"
  | "issued"
  | "cancelled";

export type Priority = "normal" | "urgent";

export interface Order {
  id: number;
  number: string;
  client_name: string;
  client_phone: string;
  device: string;
  issue: string;
  service_code: string;
  master_id: number | null;
  status: OrderStatus;
  priority: Priority;
  parts_cost_rub: number;
  total_rub: number;
  created_at: string;
  promised_at: string | null;
  ready_at: string | null;
  issued_at: string | null;
  notes: string;
  payment_method: string | null;
  paid_rub: number;
}

export interface Service {
  code: string;
  title: string;
  category: string;
  price_rub: number;
  duration_hours: number;
}

export interface Master {
  id: number;
  full_name: string;
  specialization: string;
  specialization_label?: string;
  phone: string;
  active: number;
  open_orders?: number;
}

export interface OrderEvent {
  event: string;
  detail: string;
  created_at: string;
}

export interface OrderCard {
  order: Order;
  service: Service;
  master: Master | null;
  status_label: string;
  events: OrderEvent[];
}

export interface OrdersPayload {
  count: number;
  orders: Order[];
}

export interface ServicesPayload {
  count: number;
  specializations: Record<string, string>;
  services: Service[];
}

export interface MastersPayload {
  count: number;
  specializations: Record<string, string>;
  masters: Master[];
}

export interface PromptArgument {
  name: string;
  description?: string;
  required?: boolean;
}

export interface PromptInfo {
  name: string;
  title?: string;
  description?: string;
  arguments: PromptArgument[];
}
