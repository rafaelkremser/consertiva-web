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
  'No momento, nenhuma OS aguarda aviso: todos os clientes já foram avisados. Siga para o próximo passo.'

const OWNER_TOUR: TourStep[] = [
  {
    route: '/',
    target: 'dashboard-operations',
    title: 'Visão geral da loja',
    text: 'OS em andamento, prontas para retirada e clientes aguardando aviso. A loja é fictícia e é restaurada diariamente às 4h.',
  },
  {
    route: '/',
    target: 'dashboard-revenue',
    title: 'Resultados financeiros',
    text: 'Faturamento e entregas do mês, em comparação com o mês anterior, e o gráfico dos últimos 30 dias. Esta seção é exibida apenas ao dono e aos administradores.',
  },
  {
    route: '/',
    target: 'dashboard-team',
    title: 'Por técnico e por etapa',
    text: 'As OS atribuídas a cada técnico e as entregas do mês. Logo abaixo, o tempo que as OS levam em cada etapa.',
  },
  {
    route: '/',
    target: 'notice-list-link',
    title: 'Clientes aguardando aviso',
    text: 'Orçamentos e consertos prontos cujo cliente ainda não foi avisado. Clique em "Avisar os clientes".',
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
    text: 'A lista exibe apenas as OS que precisam de aviso. Clique no número da primeira OS.',
    fallback: NOTICE_FALLBACK,
    advance: { on: 'route', when: ({ pathname }) => isOrderPage(pathname) },
  },
  {
    route: lastOrder,
    target: 'notice-action',
    title: 'Registre o aviso',
    text: 'Após contatar o cliente, registre o aviso e o canal utilizado. A OS é retirada da lista e o aviso fica registrado no histórico.',
    fallback:
      'Abra uma OS para registrar o aviso, ou siga para o próximo passo.',
    advance: { on: 'mutation', key: MUTATION_KEYS.registerCustomerNotice },
  },
  {
    route: () => firstOrder({ status: 'COMPLETED' }),
    target: 'status-action',
    title: 'Entrega ao cliente',
    text: 'Esta OS está pronta. Clique em "Mudar status" e selecione "Entregue": o valor passa a compor o faturamento de hoje.',
    fallback:
      'No momento, não há OS pronta para entrega. Siga para o próximo passo.',
    advance: {
      on: 'mutation',
      key: MUTATION_KEYS.changeServiceOrderStatus,
      when: statusChangedTo('DELIVERED'),
    },
  },
  {
    route: '/',
    target: 'dashboard-revenue',
    title: 'Entrega no faturamento',
    text: 'Cada entrega é contabilizada no faturamento do mês e no gráfico, na data em que ocorre.',
  },
  {
    route: () =>
      firstOrder(
        { status: 'OPEN' },
        (serviceOrder) => !serviceOrder.technician,
      ),
    target: 'technician-action',
    title: 'Distribua o trabalho',
    text: 'Esta OS ainda não tem técnico responsável. Clique em "Técnico" e selecione quem fará o conserto.',
    fallback:
      'Todas as OS abertas já têm técnico responsável. Siga para o próximo passo.',
    advance: { on: 'mutation', key: MUTATION_KEYS.assignTechnician },
  },
  {
    route: '/service-orders',
    target: 'new-order',
    title: 'Abertura da OS',
    text: 'Todas as OS são abertas por aqui. Clique em "Nova OS".',
    advance: {
      on: 'route',
      when: ({ pathname }) => pathname === '/service-orders/new',
    },
  },
  {
    route: newOrderPage,
    target: 'new-order-form',
    title: 'Preencha a OS',
    text: 'Busque um cliente pelo nome (por exemplo, "Ana"), escolha o aparelho e descreva o problema. O número da OS é gerado automaticamente.',
    advance: { on: 'mutation', key: MUTATION_KEYS.createServiceOrder },
  },
  {
    route: '/team',
    target: 'team-table',
    title: 'A equipe',
    text: 'A equipe da loja e o papel de cada pessoa. O dono cria contas, altera papéis e desativa o acesso de quem deixou a loja. As três contas da demonstração não podem ser alteradas.',
  },
  {
    title: 'Agora, o técnico',
    text: 'Você conheceu a loja pela visão do dono. Veja agora a rotina do técnico, responsável pelos consertos.',
    switchTo: 'TECHNICIAN',
  },
]

const TECHNICIAN_TOUR: TourStep[] = [
  {
    route: '/',
    target: 'dashboard-operations',
    title: 'O painel do técnico',
    text: 'O técnico acompanha o andamento do trabalho na loja. O faturamento e os indicadores da equipe ficam restritos ao dono e aos administradores.',
  },
  {
    route: () => firstOrder({ status: 'IN_ANALYSIS' }),
    target: 'edit-action',
    title: 'Registre o diagnóstico',
    text: 'Esta OS está em análise. Clique em "Editar" e registre o diagnóstico. O orçamento e a previsão de entrega são informados na mesma tela.',
    fallback: 'No momento, não há OS em análise. Siga para o próximo passo.',
    advance: { on: 'mutation', key: MUTATION_KEYS.editServiceOrder },
  },
  {
    route: lastOrder,
    target: 'add-item',
    title: 'Lance a peça',
    text: 'Adicione a peça ou o serviço com o respectivo valor. O total da OS é calculado automaticamente.',
    fallback: 'Abra uma OS para lançar a peça, ou siga para o próximo passo.',
    advance: { on: 'mutation', key: MUTATION_KEYS.addServiceOrderItem },
  },
  {
    route: lastOrder,
    target: 'status-action',
    title: 'Peça em falta',
    text: 'Altere o status para "Aguardando peças" e registre uma observação, como o pedido feito ao fornecedor.',
    fallback:
      'Abra uma OS para alterar o status, ou siga para o próximo passo.',
    advance: {
      on: 'mutation',
      key: MUTATION_KEYS.changeServiceOrderStatus,
      when: statusChangedTo('WAITING_PARTS'),
    },
  },
  {
    route: lastOrder,
    target: 'history',
    title: 'Histórico da OS',
    text: 'Cada alteração de status ou de técnico e cada aviso ficam registrados aqui, com o autor e a data.',
    fallback: 'Cada OS mantém o histórico de status, técnicos e avisos.',
  },
  {
    route: '/team',
    target: 'team-table',
    title: 'A equipe',
    text: 'O técnico consulta a equipe da loja, mas não cria contas nem altera papéis.',
  },
  {
    title: 'Agora, a atendente',
    text: 'Veja agora o atendimento no balcão: o cadastro do cliente e do aparelho, a abertura da OS e os avisos.',
    switchTo: 'RECEPTIONIST',
  },
]

const RECEPTIONIST_TOUR: TourStep[] = [
  {
    route: '/customers',
    target: 'new-customer',
    title: 'Cadastro do cliente',
    text: 'Clique em "Novo cliente" e informe o nome e o telefone. Os demais campos são opcionais.',
    advance: { on: 'mutation', key: MUTATION_KEYS.createCustomer },
  },
  {
    route: ({ lastCustomerPath }) => lastCustomerPath,
    target: 'new-device',
    title: 'Cadastro do aparelho',
    text: 'Cadastre o aparelho trazido pelo cliente: o tipo, a marca, o modelo e o estado em que foi recebido.',
    fallback:
      'Abra um cliente para cadastrar o aparelho, ou siga para o próximo passo.',
    advance: { on: 'mutation', key: MUTATION_KEYS.createDevice },
  },
  {
    route: ({ lastCustomerPath }) => lastCustomerPath,
    target: 'customer-new-order',
    title: 'Abra a OS',
    text: 'Clique em "Abrir OS": a partir desta tela, a OS já é aberta com este cliente.',
    fallback:
      'Abra um cliente para abrir a OS a partir dele, ou siga para o próximo passo.',
    advance: {
      on: 'route',
      when: ({ pathname }) => pathname === '/service-orders/new',
    },
  },
  {
    route: newOrderPage,
    target: 'new-order-form',
    title: 'Descreva o problema',
    text: 'Escolha o aparelho e descreva o problema relatado pelo cliente. A prioridade e a previsão de entrega são opcionais.',
    advance: { on: 'mutation', key: MUTATION_KEYS.createServiceOrder },
  },
  {
    route: '/service-orders',
    target: 'notice-filter',
    title: 'Clientes a avisar',
    text: 'Este filtro exibe apenas as OS com orçamento ou conserto pronto cujo cliente ainda não foi avisado. Clique nele.',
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
    text: 'Avise o cliente pelo canal habitual e registre o aviso aqui. Na demonstração, o botão do WhatsApp fica oculto.',
    fallback:
      'Abra uma OS para registrar o aviso, ou siga para o próximo passo.',
    advance: { on: 'mutation', key: MUTATION_KEYS.registerCustomerNotice },
  },
  {
    route: lastOrder,
    target: 'order-actions',
    title: 'Permissões da atendente',
    text: 'A atendente altera o status e registra avisos. A edição de valores, itens e técnico cabe ao dono e aos técnicos.',
    fallback:
      'Na OS, a atendente altera o status e registra avisos. A edição de valores, itens e técnico cabe ao dono e aos técnicos.',
  },
  {
    title: 'Agora, o dono',
    text: 'Por fim, veja a loja pela visão do dono: o faturamento, os indicadores da equipe e a distribuição do trabalho.',
    switchTo: 'OWNER',
  },
]

export const TOURS: Record<DemoRole, TourStep[]> = {
  OWNER: OWNER_TOUR,
  TECHNICIAN: TECHNICIAN_TOUR,
  RECEPTIONIST: RECEPTIONIST_TOUR,
}
