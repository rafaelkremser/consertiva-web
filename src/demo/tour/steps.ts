import {
  fetchServiceOrders,
  type FetchServiceOrdersQuery,
} from '@/api/fetch-service-orders'
import type { ServiceOrderStatus, ServiceOrderSummary } from '@/api/types'
import { MUTATION_KEYS, type MutationKeyName } from '@/lib/mutation-keys'

import type { DemoRole } from '../demo'

// What a step's route can look at. The data changes all day, as visitors use
// the store, so some steps pick their page when they start
export interface TourContext {
  // The current page, with its query string
  here: string
  pathname: string
  // The last order and customer pages opened, for the steps that go on there
  lastOrderPath: string | null
  lastCustomerPath: string | null
}

export type TourAdvance =
  // A page that the visitor reaches, usually by clicking the target
  | {
      on: 'route'
      when: (location: { pathname: string; search: string }) => boolean
    }
  // A change the visitor saves, in a dialog or a form
  | {
      on: 'mutation'
      key: MutationKeyName
      when?: (variables: Record<string, unknown>) => boolean
    }

export interface TourStep {
  // The page of the step. A function picks it from the data and returns null
  // when there is nothing to show (then the balloon says fallback)
  route?:
    string | ((context: TourContext) => Promise<string | null> | string | null)
  // The [data-tour] the balloon points at; without one it sits at the bottom
  target?: string
  title: string
  text: string
  // Said when the route finds nothing or the target never shows up
  fallback?: string
  // Without one, the visitor moves on with "Próximo"
  advance?: TourAdvance
  // The last step: sign in with this role and start its tour
  switchTo?: DemoRole
}

// How long a step waits for its target (the page's data loading) before
// saying its fallback
export const TARGET_TIMEOUT = 6000

const ORDER_PAGE = /^\/service-orders\/(?!new$)[^/]+$/
const CUSTOMER_PAGE = /^\/customers\/[^/]+$/

export function isOrderPage(pathname: string) {
  return ORDER_PAGE.test(pathname)
}

export function isCustomerPage(pathname: string) {
  return CUSTOMER_PAGE.test(pathname)
}

async function firstOrder(
  query: Omit<FetchServiceOrdersQuery, 'page'>,
  matches: (serviceOrder: ServiceOrderSummary) => boolean = () => true,
) {
  const { serviceOrders } = await fetchServiceOrders({ page: 1, ...query })
  const serviceOrder = serviceOrders.find(matches)

  return serviceOrder ? `/service-orders/${serviceOrder.number}` : null
}

const lastOrder = ({ lastOrderPath }: TourContext) => lastOrderPath

// The new order page keeps the customer it came with
const newOrderPage = ({ pathname, here }: TourContext) =>
  pathname === '/service-orders/new' ? here : '/service-orders/new'

const statusChangedTo =
  (status: ServiceOrderStatus) => (variables: Record<string, unknown>) =>
    variables.status === status

const NOTICE_FALLBACK =
  'Nenhuma OS esperando aviso agora: alguém já avisou todos os clientes. Siga para o próximo passo.'

const OWNER_TOUR: TourStep[] = [
  {
    route: '/',
    target: 'dashboard-operations',
    title: 'Como a loja está agora',
    text: 'OS em andamento, prontas para retirada e clientes esperando aviso. A loja é fictícia e volta ao original todo dia às 4h: pode mexer à vontade.',
  },
  {
    route: '/',
    target: 'dashboard-revenue',
    title: 'O dinheiro da loja',
    text: 'Faturamento e entregas do mês, comparados com o mês anterior, e o gráfico dos últimos 30 dias. Só o dono e os administradores veem esta parte.',
  },
  {
    route: '/',
    target: 'dashboard-team',
    title: 'Por técnico e por etapa',
    text: 'Quantas OS cada técnico tem e entregou no mês. Logo abaixo, quanto tempo as OS ficam em cada etapa.',
  },
  {
    route: '/',
    target: 'notice-list-link',
    title: 'Clientes esperando aviso',
    text: 'Orçamentos e consertos prontos que ninguém avisou ainda. Clique em "Avisar os clientes".',
    fallback: NOTICE_FALLBACK,
    advance: {
      on: 'route',
      when: ({ pathname }) => pathname === '/service-orders',
    },
  },
  {
    route: '/service-orders?needsCustomerNotice=true',
    target: 'first-order',
    title: 'Abra uma OS',
    text: 'A lista mostra só quem precisa de aviso. Clique no número da primeira OS.',
    fallback: NOTICE_FALLBACK,
    advance: { on: 'route', when: ({ pathname }) => isOrderPage(pathname) },
  },
  {
    route: lastOrder,
    target: 'notice-action',
    title: 'Registre o aviso',
    text: 'Depois de falar com o cliente, registre o aviso com o canal usado. A OS sai da lista e o aviso entra no histórico.',
    fallback:
      'Abra uma OS para registrar o aviso, ou siga para o próximo passo.',
    advance: { on: 'mutation', key: MUTATION_KEYS.registerCustomerNotice },
  },
  {
    route: () => firstOrder({ status: 'COMPLETED' }),
    target: 'status-action',
    title: 'Entregue ao cliente',
    text: 'Esta OS está pronta. Clique em "Mudar status" e marque como "Entregue": o valor entra no faturamento de hoje.',
    fallback:
      'Nenhuma OS pronta para entregar agora. Siga para o próximo passo.',
    advance: {
      on: 'mutation',
      key: MUTATION_KEYS.changeServiceOrderStatus,
      when: statusChangedTo('DELIVERED'),
    },
  },
  {
    route: '/',
    target: 'dashboard-revenue',
    title: 'Já está no faturamento',
    text: 'Uma entrega conta no faturamento do mês e no gráfico, no dia em que acontece.',
  },
  {
    route: () =>
      firstOrder(
        { status: 'OPEN' },
        (serviceOrder) => !serviceOrder.technician,
      ),
    target: 'technician-action',
    title: 'Distribua o trabalho',
    text: 'Esta OS chegou e ainda não tem técnico. Clique em "Técnico" e escolha quem vai cuidar dela.',
    fallback: 'Todas as OS abertas já têm técnico. Siga para o próximo passo.',
    advance: { on: 'mutation', key: MUTATION_KEYS.assignTechnician },
  },
  {
    route: '/service-orders',
    target: 'new-order',
    title: 'Uma OS nova',
    text: 'Toda OS começa aqui. Clique em "Nova OS".',
    advance: {
      on: 'route',
      when: ({ pathname }) => pathname === '/service-orders/new',
    },
  },
  {
    route: newOrderPage,
    target: 'new-order-form',
    title: 'Preencha a OS',
    text: 'Busque um cliente pelo nome (tente "Ana"), escolha o aparelho e descreva o problema. O número da OS sai sozinho.',
    advance: { on: 'mutation', key: MUTATION_KEYS.createServiceOrder },
  },
  {
    route: '/team',
    target: 'team-table',
    title: 'A equipe',
    text: 'Quem trabalha na loja e o papel de cada um. O dono cria contas, muda papéis e tira o acesso de quem saiu. As três contas da demonstração ficam travadas.',
  },
  {
    title: 'Agora, o técnico',
    text: 'Você viu a loja como dono. Veja o mesmo dia pelos olhos do técnico, que cuida dos consertos.',
    switchTo: 'TECHNICIAN',
  },
]

const TECHNICIAN_TOUR: TourStep[] = [
  {
    route: '/',
    target: 'dashboard-operations',
    title: 'O painel do técnico',
    text: 'O técnico vê como está o trabalho da loja. O faturamento e os números da equipe ficam com o dono.',
  },
  {
    route: () => firstOrder({ status: 'IN_ANALYSIS' }),
    target: 'edit-action',
    title: 'Registre o diagnóstico',
    text: 'Esta OS está em análise. Clique em "Editar" e escreva o diagnóstico. Orçamento e previsão de entrega ficam no mesmo lugar.',
    fallback: 'Nenhuma OS em análise agora. Siga para o próximo passo.',
    advance: { on: 'mutation', key: MUTATION_KEYS.editServiceOrder },
  },
  {
    route: lastOrder,
    target: 'add-item',
    title: 'Lance a peça',
    text: 'Adicione a peça ou o serviço com o valor. O total da OS soma sozinho.',
    fallback: 'Abra uma OS para lançar a peça, ou siga para o próximo passo.',
    advance: { on: 'mutation', key: MUTATION_KEYS.addServiceOrderItem },
  },
  {
    route: lastOrder,
    target: 'status-action',
    title: 'Faltou a peça?',
    text: 'Mude o status para "Aguardando peças" e escreva uma observação, como o pedido feito ao fornecedor.',
    fallback: 'Abra uma OS para mudar o status, ou siga para o próximo passo.',
    advance: {
      on: 'mutation',
      key: MUTATION_KEYS.changeServiceOrderStatus,
      when: statusChangedTo('WAITING_PARTS'),
    },
  },
  {
    route: lastOrder,
    target: 'history',
    title: 'Tudo fica no histórico',
    text: 'Cada mudança de status, técnico e aviso aparece aqui, com quem fez e quando.',
    fallback: 'Cada OS guarda o histórico de status, técnico e avisos.',
  },
  {
    route: '/team',
    target: 'team-table',
    title: 'A equipe',
    text: 'O técnico vê quem está na loja, mas não cria contas nem muda papéis.',
  },
  {
    title: 'Agora, a atendente',
    text: 'Veja o balcão: o cadastro do cliente e do aparelho, a abertura da OS e os avisos.',
    switchTo: 'RECEPTIONIST',
  },
]

const RECEPTIONIST_TOUR: TourStep[] = [
  {
    route: '/customers',
    target: 'new-customer',
    title: 'Cliente novo no balcão',
    text: 'Clique em "Novo cliente" e cadastre o nome e o telefone. O resto é opcional.',
    advance: { on: 'mutation', key: MUTATION_KEYS.createCustomer },
  },
  {
    route: ({ lastCustomerPath }) => lastCustomerPath,
    target: 'new-device',
    title: 'O aparelho',
    text: 'Cadastre o aparelho que o cliente trouxe: o tipo, a marca, o modelo e o estado em que chegou.',
    fallback:
      'Abra um cliente para cadastrar o aparelho, ou siga para o próximo passo.',
    advance: { on: 'mutation', key: MUTATION_KEYS.createDevice },
  },
  {
    route: ({ lastCustomerPath }) => lastCustomerPath,
    target: 'customer-new-order',
    title: 'Abra a OS',
    text: 'Clique em "Abrir OS": daqui, a OS já começa com este cliente.',
    fallback:
      'Abra um cliente para abrir a OS por ele, ou siga para o próximo passo.',
    advance: {
      on: 'route',
      when: ({ pathname }) => pathname === '/service-orders/new',
    },
  },
  {
    route: newOrderPage,
    target: 'new-order-form',
    title: 'Descreva o problema',
    text: 'Escolha o aparelho e descreva o que o cliente contou. A prioridade e a previsão de entrega são opcionais.',
    advance: { on: 'mutation', key: MUTATION_KEYS.createServiceOrder },
  },
  {
    route: '/service-orders',
    target: 'notice-filter',
    title: 'Quem precisa de aviso',
    text: 'Este filtro deixa só as OS com orçamento ou conserto pronto que ninguém avisou ainda. Clique nele.',
    advance: {
      on: 'route',
      when: ({ search }) =>
        new URLSearchParams(search).get('needsCustomerNotice') === 'true',
    },
  },
  {
    route: '/service-orders?needsCustomerNotice=true',
    target: 'first-order',
    title: 'Abra uma OS',
    text: 'Clique no número da primeira OS da lista.',
    fallback: NOTICE_FALLBACK,
    advance: { on: 'route', when: ({ pathname }) => isOrderPage(pathname) },
  },
  {
    route: lastOrder,
    target: 'notice-action',
    title: 'Registre o aviso',
    text: 'Avise o cliente pelo canal de sempre e registre aqui. Na demonstração, o botão que abre o WhatsApp fica escondido.',
    fallback:
      'Abra uma OS para registrar o aviso, ou siga para o próximo passo.',
    advance: { on: 'mutation', key: MUTATION_KEYS.registerCustomerNotice },
  },
  {
    route: lastOrder,
    target: 'order-actions',
    title: 'O que a atendente faz na OS',
    text: 'A atendente muda o status e registra avisos. Editar valores, itens e técnico fica com o dono e os técnicos.',
    fallback:
      'Na OS, a atendente muda o status e registra avisos. Editar valores, itens e técnico fica com o dono e os técnicos.',
  },
  {
    title: 'Agora, o dono',
    text: 'Por fim, veja a loja como dono: o faturamento, os números da equipe e a distribuição do trabalho.',
    switchTo: 'OWNER',
  },
]

export const TOURS: Record<DemoRole, TourStep[]> = {
  OWNER: OWNER_TOUR,
  TECHNICIAN: TECHNICIAN_TOUR,
  RECEPTIONIST: RECEPTIONIST_TOUR,
}
