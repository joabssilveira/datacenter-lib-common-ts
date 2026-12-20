// tipos de outbox_events
// subsistemas podem extender seus tipos
export const OutboxEventType = {
  userCreated: 'dc:user_created', // notificando que foi criado
  userUpdated: 'dc:user_updated', // notificando que foi atualizado
  workgroupCreated: 'dc:workgroup_created', // notificando que foi criado
  workgroupUpdated: 'dc:workgroup_updated', // notificando que foi alterado
  workgroupRemoved: 'dc:workgroup_removed', // notificando que foi removido
} as const
export type OutboxEventType = typeof OutboxEventType[keyof typeof OutboxEventType]

// payload de cada tipo que vai no campo "payload" do registro no banco da tabela outbox_events
// subsistemas podem extender seus payload de acordo com seus OutboxEventType

export interface IOutboxEventPayloadUserCreated {
  uuid: string,
  validated: boolean,
}

export interface IOutboxEventPayloadUserUpdated {
  uuid: string,
  validatedAssigned: boolean,
}

export interface IOutboxEventPayloadWorkgroupCreated {
  uuid: string,
  ownerUuid: string,
  name: string,
}

export interface IOutboxEventPayloadWorkgroupUpdated {
  uuid: string,
  name: string,
}

export interface IOutboxEventPayloadWorkgroupRemoved {
  uuid: string,
}

// 

// datacenter-lib-server-ts.OutboxEventModel usa no validate do campo status
export const OutboxEventStatus = {
  valid: 'valid',
  canceled: 'canceled',
} as const
export type OutboxEventStatus = typeof OutboxEventStatus[keyof typeof OutboxEventStatus]

// representa o registro na tabela outbox_events
// subsistemas que extendem OutboxEventType devem extender mudando o T e o P, ja que seus tipos serao diferentes 
// datacenter-lib-server-ts.OutboxEventModel usa no init como generico de ModelDefined
// datacenter-lib-dao-sequelize-ts usa no IModel
export interface IOutboxEvent<
  T = OutboxEventType,
  P = IOutboxEventPayloadUserCreated
  | IOutboxEventPayloadUserUpdated
  | IOutboxEventPayloadWorkgroupCreated
  | IOutboxEventPayloadWorkgroupRemoved,
> {
  id: string,
  idempotencyKey: string, // unique where status in peding or processing
  eventType: T,
  payload: P,
  status: OutboxEventStatus,
  createdAt: Date,
  listenerProcesses?: IOutboxEventListenerProcess[]
}

export const OutboxEventListenerProcessStatus = {
  processing: 'processing',
  processed: 'processed',
  failed: 'failed',
} as const
export type OutboxEventListenerProcessStatus = typeof OutboxEventListenerProcessStatus[keyof typeof OutboxEventListenerProcessStatus]

// representa a iteracao do agent em relacao ao outbox_events
// no bando fica na tabela outbox_event_listener_processes
export interface IOutboxEventListenerProcess<TOutboxEvent = IOutboxEvent> {
  id: string,
  listenerId: string,
  outboxEventId: string,
  outboxEvent?: TOutboxEvent,

  status: OutboxEventListenerProcessStatus,
  createdAt: Date,
  processedAt: Date,
  retryCount: number,
  message: string,
  correlationId: string,
  // ultima atividade do agent sobre o registro
  updatedAt?: Date,
}

// OutboxEventNotifyPayload é o conteúdo (pequeno, de propósito) enviado via pg_notify.
// Carregamos só id + event_type e buscamos a linha real na tabela outbox_events.
// Isso evita o limite de ~8000 bytes do NOTIFY e garante que sempre lemos o
// dado autoritativo (com status atualizado) direto da tabela, dentro de uma
// transação com FOR UPDATE SKIP LOCKED — importante se um dia houver mais de
// uma instância do agente rodando contra o mesmo banco.
// 
// representa o payload que é enviado na notificacao do postgres
// é enviado pelo trigger na tabela outbox_events
// o agent consome essa notificacao e consulta o evento em outbox_events pelo id
export interface IOutboxEventNotifyPayload {
  id: string,
  event_type: string,
}