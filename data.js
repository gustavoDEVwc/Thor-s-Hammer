// Base de dados do Thor's Hammer: exercícios, técnicas, treinos prontos, alongamentos e troféus.
// X(id, nome, grupo, equipamento, nível, descrição, guia(link), também-aparece-em[])
// Campo `gif`: link do GIF de execução (vazio por padrão; preenchido na aba Gestão).

const X = (id, name, group, tool, level, detail, ref = '', also = []) => ({
  id, name, group, tool, level, detail, ref, also,
  equipment: tool === 'Peso corporal' ? 'Sem equipamento' : 'Equipamento',
  muscles: '', gif: ''
});
const H = (id, name, group, tool, detail = 'Exercício da versão anterior do app.') => ({ ...X(id, name, group, tool, 'Iniciante', detail), hidden: true });

const BI = 'https://www.hipertrofia.org/blog/2019/04/17/exercicios-para-biceps/#';
const TR = 'https://www.hipertrofia.org/blog/exercicios-de-musculacao/exercicios-para-triceps/#';
const CO = 'https://www.hipertrofia.org/blog/2019/05/05/exercicios-para-costas/#';
const AN = 'https://www.hipertrofia.org/blog/2018/02/18/exercicios-para-antebraco/#';
const AB = 'https://www.hipertrofia.org/blog/2017/09/21/exercicios-para-abdomen/#';

export const GROUPS = ['Peito', 'Costas', 'Ombros', 'Trapézio', 'Bíceps', 'Tríceps', 'Antebraço', 'Abdomen', 'Quadríceps', 'Posterior de coxa', 'Glúteos', 'Panturrilha', 'Cardio'];
export const TOOLS = ['Peso corporal', 'Halteres', 'Barra', 'Máquina', 'Polia', 'Corda'];
const I = 'Iniciante', M = 'Intermediário';

export const baseExercises = [
  // BÍCEPS
  X('rosca-direta', 'Rosca direta', 'Bíceps', 'Barra', I, 'Em pé, cotovelos junto ao tronco: suba a barra flexionando os cotovelos, sem balançar o corpo.', BI + 'Rosca-direta'),
  X('rosca-simultanea', 'Rosca simultânea', 'Bíceps', 'Halteres', I, 'Suba os dois halteres ao mesmo tempo, com as palmas viradas para cima, e desça devagar.', BI + 'Rosca-simultanea'),
  X('rosca-direta-polia', 'Rosca direta na polia', 'Bíceps', 'Polia', I, 'Na polia baixa, cotovelos fixos ao lado do corpo, mantendo tensão constante em todo o movimento.', BI + 'Rosca-direta-na-polia'),
  X('rosca-concentrada', 'Rosca concentrada', 'Bíceps', 'Halteres', I, 'Sentado, apoie o cotovelo na parte interna da coxa e suba o halter devagar, contraindo no topo.', BI + 'Rosca-concentrada'),
  X('rosca-inclinada', 'Rosca inclinada', 'Bíceps', 'Halteres', M, 'Sentado em banco inclinado (45–60°), braços pendentes para trás: alonga mais o bíceps na descida.', BI + 'Rosca-inclinada'),
  X('rosca-spider', 'Rosca spider', 'Bíceps', 'Barra', M, 'Deitado de peito em um banco inclinado, braços pendentes à frente: suba a barra sem usar impulso.', BI + 'Rosca-spider'),
  X('rosca-alternada', 'Rosca alternada', 'Bíceps', 'Halteres', I, 'Alterne os braços girando o punho durante a subida e desça sem soltar a carga.', BI + 'Rosca-alternada'),
  X('rosca-scott', 'Rosca Scott', 'Bíceps', 'Barra', M, 'Braços apoiados no banco Scott; controle a descida e evite estender totalmente os cotovelos no fim.', BI + 'Rosca-scott'),
  X('rosca-martelo', 'Rosca martelo', 'Bíceps', 'Halteres', I, 'Pegada neutra (polegares para cima) e cotovelos fixos. Trabalha bíceps, braquial e antebraço.', BI + 'Rosca-martelo', ['Antebraço']),
  X('rosca-arrastada', 'Rosca arrastada (drag curl)', 'Bíceps', 'Barra', M, 'A barra sobe encostada ao tronco enquanto os cotovelos vão para trás, reduzindo a ajuda dos ombros.', BI + 'Rosca-arrastada'),
  X('rosca-zottman', 'Rosca Zottman', 'Bíceps', 'Halteres', M, 'Suba com as palmas para cima, gire os punhos no topo e desça com as palmas para baixo.', BI + 'Rosca-Zottman', ['Antebraço']),
  // TRÍCEPS
  X('triceps-corda', 'Tríceps corda', 'Tríceps', 'Corda', I, 'Cotovelos junto ao corpo: estenda e, no final, abra a corda para os lados para contrair mais.', TR + 'triceps-corda'),
  X('triceps-frances', 'Tríceps francês', 'Tríceps', 'Halteres', M, 'Com o halter atrás da cabeça, estenda os cotovelos mantendo-os apontados para cima.', TR + 'triceps-frances'),
  X('triceps-pulley', 'Tríceps com barra reta ou W (pulley)', 'Tríceps', 'Polia', I, 'Cotovelos junto ao corpo: estenda os antebraços até o final, sem mover os ombros.', TR + 'triceps-barra-reta-w'),
  X('supino-fechado', 'Supino fechado', 'Tríceps', 'Barra', M, 'Pegada na largura dos ombros e cotovelos próximos ao corpo ao descer a barra.', TR + 'supino-fechado'),
  X('triceps-invertido', 'Tríceps invertido', 'Tríceps', 'Polia', M, 'Na polia com pegada supinada (palmas para cima), estenda os cotovelos mantendo-os junto ao corpo.', TR + 'triceps-invertido'),
  X('flexao-diamante', 'Flexão diamante', 'Tríceps', 'Peso corporal', M, 'Mãos juntas formando um losango sob o peito; desça com os cotovelos próximos ao corpo.', TR + 'flexao-diamante'),
  X('triceps-banco', 'Tríceps banco', 'Tríceps', 'Peso corporal', I, 'Mãos apoiadas em um banco atrás do corpo: flexione os cotovelos sem elevar os ombros.', TR + 'triceps-banco'),
  X('triceps-coice', 'Tríceps coice', 'Tríceps', 'Halteres', I, 'Tronco inclinado e cotovelo fixo junto ao corpo: estenda o antebraço para trás.', TR + 'triceps-coice'),
  X('triceps-testa', 'Rosca testa (tríceps testa)', 'Tríceps', 'Barra', M, 'Deitado, flexione só os cotovelos levando a barra em direção à testa e estenda.', TR + 'rosca-testa'),
  // PEITO
  X('supino-inclinado', 'Supino inclinado', 'Peito', 'Barra', M, 'Banco a 30–45°: empurre a carga sobre a parte alta do peito, sem arquear a lombar.'),
  X('supino-reto', 'Supino reto', 'Peito', 'Barra', M, 'Escápulas firmes no banco e pés no chão. Desça a barra até o peito e empurre sem tirar o quadril do banco.'),
  X('supino-declinado', 'Supino declinado', 'Peito', 'Barra', M, 'Banco declinado: foca a parte inferior do peito. Com cargas altas, treine com um parceiro.'),
  X('crucifixo', 'Crucifixo', 'Peito', 'Halteres', M, 'Abra os braços em arco com os cotovelos semiflexionados e feche contraindo o peito.'),
  X('supino-maquina', 'Supino máquina', 'Peito', 'Máquina', I, 'Ajuste o banco para que as pegadas fiquem na altura do meio do peito e empurre de forma controlada.'),
  X('paralelas', 'Paralelas', 'Peito', 'Peso corporal', M, 'Tronco inclinado à frente foca o peito; ereto foca o tríceps. Desça até o ombro ficar na altura do cotovelo.', TR + 'paralelas', ['Tríceps']),
  X('pullover', 'Pullover com halteres', 'Peito', 'Halteres', M, 'Deitado, leve o halter para trás da cabeça com os braços semiestendidos e volte até acima do peito.'),
  X('voador-maquina', 'Voador (máquina)', 'Peito', 'Máquina', I, 'Cotovelos levemente flexionados: junte os braços à frente e volte devagar, alongando o peito.'),
  X('flexao', 'Flexão de braço', 'Peito', 'Peso corporal', I, 'Corpo alinhado, desça o peito com controle. Apoie os joelhos para adaptar.'),
  X('crossover-alta', 'Crossover polia alta', 'Peito', 'Polia', M, 'Polias altas: puxe as mãos para baixo e à frente, foco na parte inferior do peito.'),
  X('crossover-media', 'Crossover polia média', 'Peito', 'Polia', M, 'Polias na altura do ombro: traga as mãos à frente do corpo, foco no peito central.'),
  X('crossover-baixa', 'Crossover polia baixa', 'Peito', 'Polia', M, 'Polias baixas: eleve as mãos em arco até a altura do rosto, foco na parte superior do peito.'),
  // OMBROS
  X('desenvolvimento-barra', 'Desenvolvimento com barra', 'Ombros', 'Barra', M, 'Empurre a barra acima da cabeça sem arquear a lombar, com o abdômen firme.'),
  X('desenvolvimento', 'Desenvolvimento com halteres', 'Ombros', 'Halteres', M, 'Empurre os halteres acima da cabeça sem arquear a lombar.'),
  X('desenvolvimento-arnold', 'Desenvolvimento Arnold', 'Ombros', 'Halteres', M, 'Comece com as palmas viradas para você e gire os punhos enquanto empurra os halteres para cima.'),
  X('desenvolvimento-maquina', 'Desenvolvimento máquina', 'Ombros', 'Máquina', I, 'Empurre as pegadas acima da cabeça sem encolher os ombros em direção às orelhas.'),
  X('elevacao-lateral', 'Elevação lateral com halteres', 'Ombros', 'Halteres', I, 'Eleve os braços até a altura dos ombros com cotovelos levemente flexionados e desça devagar.'),
  X('elevacao-lateral-maquina', 'Elevação lateral máquina', 'Ombros', 'Máquina', I, 'Antebraços nas almofadas: eleve os braços até a altura dos ombros.'),
  X('elevacao-lateral-polia', 'Elevação lateral polia', 'Ombros', 'Polia', I, 'De lado para a polia baixa, eleve o braço lateralmente até o ombro, com tensão constante.'),
  X('elevacao-frontal', 'Elevação frontal com halteres', 'Ombros', 'Halteres', I, 'Eleve o halter à frente até a altura dos ombros, sem balançar o corpo.'),
  X('elevacao-frontal-unilateral', 'Elevação frontal unilateral com halteres', 'Ombros', 'Halteres', I, 'Um braço de cada vez, mantendo o tronco estável e sem impulso.'),
  X('elevacao-frontal-barra', 'Elevação frontal com barra', 'Ombros', 'Barra', I, 'Eleve a barra à frente até a altura dos ombros, com os braços quase estendidos.'),
  X('elevacao-lateral-inclinada', 'Elevação lateral inclinada com halteres', 'Ombros', 'Halteres', M, 'Tronco inclinado à frente, abra os braços para os lados: foca o deltoide posterior.'),
  X('elevacao-lateral-cabo', 'Elevação lateral com cabo', 'Ombros', 'Polia', M, 'Com o cabo cruzado à frente do corpo, eleve o braço lateralmente mantendo a tensão do início ao fim.'),
  X('remada-alta-barra', 'Remada alta com barra', 'Ombros', 'Barra', M, 'Puxe a barra rente ao corpo até a altura do peito, com os cotovelos acima das mãos.', '', ['Trapézio']),
  X('remada-alta-halteres', 'Remada alta com halteres', 'Ombros', 'Halteres', M, 'Puxe os halteres rente ao corpo até o peito, cotovelos acima das mãos.', '', ['Trapézio']),
  X('face-pull', 'Face pull', 'Ombros', 'Corda', M, 'Puxe a corda em direção ao rosto abrindo os cotovelos. Ótimo para postura e ombro posterior.', '', ['Trapézio']),
  X('voador-invertido', 'Voador invertido', 'Ombros', 'Máquina', I, 'Peito apoiado, abra os braços para trás focando a parte posterior do ombro e as costas.', CO + 'voador-invertido', ['Costas']),
  X('crucifixo-invertido-halteres', 'Crucifixo invertido com halteres', 'Ombros', 'Halteres', M, 'Tronco inclinado, abra os braços para os lados com cotovelos semiflexionados.'),
  X('crucifixo-invertido-polia', 'Crucifixo invertido na polia', 'Ombros', 'Polia', M, 'Polias altas cruzadas: segure os cabos opostos e abra os braços para trás.'),
  // TRAPÉZIO
  X('encolhimento-barra', 'Encolhimento com barra', 'Trapézio', 'Barra', I, 'Eleve os ombros em direção às orelhas, pause e desça sem girar os ombros.'),
  X('encolhimento-barra-tras', 'Encolhimento com barra por trás', 'Trapézio', 'Barra', M, 'Barra atrás do corpo: suba os ombros na vertical, sem projetar a cabeça para frente.'),
  X('encolhimento', 'Encolhimento', 'Trapézio', 'Halteres', I, 'Com halteres ao lado do corpo, eleve os ombros, pause e desça com controle.', CO + 'encolhimento', ['Costas']),
  X('elevacao-y', 'Elevação em Y com halteres', 'Trapézio', 'Halteres', M, 'Inclinado ou deitado de peito em banco, eleve os braços em formato de Y com os polegares para cima.'),
  X('depressao-escapular', 'Depressão escapular na polia alta', 'Trapézio', 'Polia', M, 'Na polia alta, com os braços estendidos, abaixe as escápulas sem dobrar os cotovelos.'),
  // COSTAS
  X('barra-fixa', 'Barra fixa', 'Costas', 'Peso corporal', M, 'Pegada um pouco mais larga que os ombros; suba até o queixo passar a barra, sem balançar.', CO + 'barra-fixa'),
  X('pulley-aberto', 'Pulley costas aberto', 'Costas', 'Polia', I, 'Pegada aberta: puxe a barra até a clavícula levando os cotovelos para baixo, sem balançar o tronco.', CO + 'pulley-costas'),
  X('pulley-fechado', 'Pulley costas fechado', 'Costas', 'Polia', I, 'Pegada fechada ou neutra: puxe em direção ao peito mantendo o tórax aberto.'),
  X('remada-curvada', 'Remada curvada', 'Costas', 'Barra', M, 'Incline o tronco com a coluna neutra e traga a carga em direção ao abdômen.', CO + 'remada-curvada'),
  X('remada-serrote', 'Remada serrote', 'Costas', 'Halteres', I, 'Apoie joelho e mão no banco; puxe o halter em direção ao quadril com o tronco estável.', CO + 'remada-serrote'),
  X('pulldown', 'Pulldown', 'Costas', 'Polia', M, 'Braços quase estendidos: desça a barra até as coxas com foco nas costas, não nos braços.', CO + 'pulldown'),
  X('remada-baixa', 'Remada baixa aberta', 'Costas', 'Polia', I, 'Sentado, pegada aberta: puxe até o abdômen com a coluna ereta e junte as escápulas no final.', CO + 'remada-baixa'),
  X('remada-baixa-fechada', 'Remada baixa fechada', 'Costas', 'Polia', I, 'Pegada fechada (triângulo): puxe até o abdômen, cotovelos rente ao corpo.'),
  X('remada-cavalinho', 'Remada cavalinho', 'Costas', 'Barra', M, 'Barra presa em um canto (T-bar): incline o tronco e puxe em direção ao peito.', CO + 'remada-cavalinho'),
  X('chin-up', 'Barra fixa supinada (chin up)', 'Costas', 'Peso corporal', M, 'Pegada com as palmas para você, na largura dos ombros. Suba até o queixo passar da barra e desça controlando.', CO + 'chin-up', ['Bíceps']),
  X('voador-invertido-polia', 'Voador invertido polia', 'Costas', 'Polia', M, 'Polias altas cruzadas: abra os braços para trás juntando as escápulas.'),
  // ANTEBRAÇO
  X('rosca-punho', 'Rosca punho', 'Antebraço', 'Barra', I, 'Antebraços apoiados com as palmas para cima: flexione apenas os punhos, subindo e descendo a carga.', AN + 'rosca-punho'),
  X('rosca-punho-invertida', 'Rosca punho invertida', 'Antebraço', 'Barra', I, 'Antebraços apoiados com as palmas para baixo: estenda os punhos elevando a carga.', AN + 'rosca-punho-invertida'),
  X('dead-hang', 'Suspensão na barra (dead hang)', 'Antebraço', 'Peso corporal', I, 'Pendure-se na barra com os braços estendidos pelo máximo de tempo possível, sem balançar.', AN + 'suspensao-barra'),
  X('rosca-inversa', 'Rosca inversa', 'Antebraço', 'Barra', I, 'Pegada pronada (palmas para baixo): suba a barra mantendo os punhos firmes.', AN + 'rosca-inversa'),
  X('rolo-de-punho', 'Rolo de punho', 'Antebraço', 'Barra', M, 'Enrole e desenrole a corda com carga em um bastão, usando só os punhos e antebraços.', AN + 'rolo-de-punho'),
  // ABDOMEN
  X('abdominal', 'Abdominal reto (tradicional)', 'Abdomen', 'Peso corporal', I, 'Eleve os ombros do chão usando o abdômen, sem puxar o pescoço.', AB + 'abdominal-reto'),
  X('abdominal-polia', 'Abdominal na polia', 'Abdomen', 'Polia', I, 'Ajoelhado diante da polia alta, flexione o tronco contraindo o abdômen, sem puxar com os braços.', AB + 'abdominal-na-polia'),
  X('abdominal-infra-paralelas', 'Abdominal infra paralelas', 'Abdomen', 'Peso corporal', M, 'Apoiado nas paralelas, eleve os joelhos ou as pernas sem balançar o corpo.', AB + 'abdominal-infra-paralelas'),
  X('prancha', 'Prancha abdominal', 'Abdomen', 'Peso corporal', I, 'Abdômen contraído e corpo alinhado da cabeça aos calcanhares.', AB + 'prancha-abdominal'),
  X('abdominal-maquina', 'Abdominal na máquina', 'Abdomen', 'Máquina', I, 'Flexione o tronco contraindo o abdômen, sem puxar com os braços.', AB + 'abdominal-na-maquina'),
  X('abdominal-tesoura', 'Abdominal tesoura', 'Abdomen', 'Peso corporal', I, 'Deitado, alterne as pernas esticadas para cima e para baixo, com a lombar apoiada.', AB + 'abdominal-tesoura'),
  X('abdominal-remador', 'Abdominal remador', 'Abdomen', 'Peso corporal', I, 'Alterne entre o tronco deitado e sentado, trazendo joelhos e braços ao centro, como um remo.', AB + 'abdominal-remador'),
  X('abdominal-infra-solo', 'Abdominal infra solo (abdominal inverso)', 'Abdomen', 'Peso corporal', I, 'Deitado, eleve as pernas até a vertical e desça devagar, sem arquear a lombar.', AB + 'abdominal-infra-solo'),
  X('abdominal-cruzado', 'Abdominal cruzado', 'Abdomen', 'Peso corporal', I, 'Leve o cotovelo em direção ao joelho oposto, alternando os lados com controle.', AB + 'abdominal-cruzado'),
  X('roda-abdominal', 'Roda abdominal', 'Abdomen', 'Peso corporal', M, 'Ajoelhado, role a roda à frente mantendo o abdômen firme e volte sem arquear a lombar.', AB + 'roda-abdominal'),
  X('abdominal-declinado', 'Abdominal declinado', 'Abdomen', 'Peso corporal', M, 'No banco declinado, suba o tronco contraindo o abdômen, sem puxar o pescoço.', AB + 'abdominal-declinado'),
  X('abdominal-lateral', 'Abdominal lateral', 'Abdomen', 'Peso corporal', I, 'Deitado de lado ou em pé, incline o tronco lateralmente contraindo os oblíquos.', AB + 'abdominal-lateral'),
  X('abdominal-invertido', 'Abdominal invertido (infra no solo)', 'Abdomen', 'Peso corporal', M, 'Com as pernas na vertical, eleve o quadril do chão levando os pés ao teto.', AB + 'abdominal-invertido'),
  // QUADRÍCEPS
  X('agachamento-barra', 'Agachamento livre com barra', 'Quadríceps', 'Barra', M, 'Barra apoiada nas costas e tronco firme; desça até onde a mobilidade permitir, mantendo a coluna neutra.'),
  X('agachamento-frontal', 'Agachamento frontal com barra', 'Quadríceps', 'Barra', M, 'Barra apoiada à frente dos ombros, cotovelos altos e tronco ereto ao descer.'),
  X('bulgaro', 'Agachamento búlgaro com halter', 'Quadríceps', 'Halteres', M, 'Pé de trás apoiado no banco; desça com o tronco levemente inclinado e o joelho alinhado.'),
  X('leg-press', 'Leg press 45', 'Quadríceps', 'Máquina', I, 'Desça até onde sua mobilidade permitir sem tirar o quadril do encosto.'),
  X('leg-press-articulado', 'Leg press articulado', 'Quadríceps', 'Máquina', I, 'Na máquina articulada, empurre a plataforma com os pés firmes, sem travar os joelhos.'),
  X('agachamento-hack', 'Agachamento Hack', 'Quadríceps', 'Máquina', M, 'Costas apoiadas, pés na largura dos ombros; desça com controle e suba empurrando o chão.'),
  X('agachamento-sumo', 'Agachamento Sumo', 'Quadríceps', 'Halteres', I, 'Pés bem afastados e pontas para fora; desça com o tronco ereto, joelhos na direção dos pés.'),
  X('afundo', 'Afundo', 'Quadríceps', 'Halteres', I, 'Dê um passo à frente e desça o joelho de trás em direção ao chão, com o tronco ereto.'),
  X('passada', 'Passada', 'Quadríceps', 'Halteres', I, 'Caminhe dando passos longos, descendo o joelho de trás a cada passo.', '', ['Glúteos']),
  X('step-up', 'Elevação (step-up no banco)', 'Quadríceps', 'Halteres', I, 'Suba em um banco empurrando com a perna da frente e desça controlando. Alterne as pernas.'),
  X('extensora', 'Cadeira extensora', 'Quadríceps', 'Máquina', I, 'Estenda os joelhos sem bater a carga e desça devagar.'),
  // POSTERIOR DE COXA
  X('mesa-flexora', 'Mesa flexora', 'Posterior de coxa', 'Máquina', I, 'Deitado, flexione os joelhos levando os calcanhares aos glúteos, sem tirar o quadril do banco.'),
  X('flexao-nordica', 'Flexão nórdica', 'Posterior de coxa', 'Peso corporal', M, 'Ajoelhado com os pés presos, desça o tronco à frente o mais lento possível e volte.'),
  X('good-morning', 'Good Morning', 'Posterior de coxa', 'Barra', M, 'Barra nas costas: incline o tronco levando o quadril para trás, coluna neutra e joelhos levemente flexionados.'),
  X('stiff', 'Stiff', 'Posterior de coxa', 'Barra', M, 'Leve o quadril para trás com a coluna neutra e os joelhos levemente flexionados, sentindo o posterior alongar.'),
  // GLÚTEOS
  X('agachamento-livre', 'Agachamento livre', 'Glúteos', 'Peso corporal', I, 'Leve o quadril para trás, acompanhe os joelhos na direção dos pés e mantenha o tronco firme.', '', ['Quadríceps']),
  X('terra-romeno', 'Levantamento terra romeno', 'Glúteos', 'Barra', M, 'Quadril para trás com a barra rente às pernas, coluna neutra e joelhos levemente flexionados.', '', ['Posterior de coxa']),
  X('hip-thrust', 'Elevação pélvica (hip thrust)', 'Glúteos', 'Barra', M, 'Costas apoiadas no banco: suba o quadril até alinhar tronco e coxas, apertando os glúteos.'),
  X('gluteo-polia', 'Extensão de quadril na polia', 'Glúteos', 'Polia', I, 'Com tornozeleira, estenda a perna para trás sem arquear a lombar.'),
  // PANTURRILHA
  X('panturrilha-maquina', 'Elevação panturrilha na máquina', 'Panturrilha', 'Máquina', I, 'Em pé, amplitude completa: desça o calcanhar alongando e suba o máximo que conseguir.'),
  X('panturrilha-legpress', 'Elevação panturrilha no leg press', 'Panturrilha', 'Máquina', I, 'Apenas a ponta dos pés na plataforma: empurre e volte alongando a panturrilha.'),
  X('panturrilha', 'Elevação panturrilha com peso do corpo', 'Panturrilha', 'Peso corporal', I, 'Suba na ponta dos pés, pause brevemente e desça com controle. Use um degrau para mais amplitude.'),
  X('panturrilha-barra', 'Elevação de panturrilha com barra livre', 'Panturrilha', 'Barra', M, 'Com a barra nas costas, suba na ponta dos pés e desça alongando.'),
  X('panturrilha-sentado', 'Elevação panturrilha sentado na máquina', 'Panturrilha', 'Máquina', I, 'Joelhos a 90°: suba e desça com controle, pausando no topo (trabalha o sóleo).'),
  X('panturrilha-sentado-halteres', 'Elevação panturrilha sentado com halteres', 'Panturrilha', 'Halteres', I, 'Sentado com halteres sobre os joelhos, suba na ponta dos pés e desça alongando.'),
  // CARDIO
  X('polichinelo', 'Polichinelo', 'Cardio', 'Peso corporal', I, 'Aterre suavemente e ajuste a amplitude ao seu condicionamento.'),
  X('bike', 'Bicicleta ergométrica', 'Cardio', 'Máquina', I, 'Ritmo confortável, com o banco ajustado para não estender demais os joelhos.'),
  X('esteira', 'Caminhada na esteira', 'Cardio', 'Máquina', I, 'Comece em ritmo confortável e aumente a inclinação ou a velocidade gradualmente.'),
  X('eliptico', 'Elíptico', 'Cardio', 'Máquina', I, 'Postura ereta, passadas fluidas e braços acompanhando o movimento.'),
  X('corda', 'Pular corda', 'Cardio', 'Corda', M, 'Saltos pequenos, punhos fazendo o giro e aterrissagem suave nas pontas dos pés.'),
  X('remo-ergometro', 'Remo ergométrico', 'Cardio', 'Máquina', M, 'Empurre com as pernas, depois incline o tronco e puxe com os braços; volte na ordem inversa.'),
  X('escada', 'Simulador de escada', 'Cardio', 'Máquina', I, 'Passos completos, sem apoiar o peso do corpo nas mãos.'),
  // Exercícios da versão anterior: ficam ocultos, só para treinos salvos continuarem funcionando
  H('remada-maquina', 'Remada na máquina', 'Costas', 'Máquina'), H('remada-mochila', 'Remada com mochila', 'Costas', 'Peso corporal'),
  H('barra-assistida', 'Barra assistida (máquina)', 'Costas', 'Máquina'), H('hiperextensao', 'Hiperextensão lombar', 'Costas', 'Peso corporal'),
  H('pike-pushup', 'Flexão pike', 'Ombros', 'Peso corporal'), H('flexao-inclinada', 'Flexão inclinada', 'Peito', 'Peso corporal'),
  H('supino-reto-halter', 'Supino reto com halteres', 'Peito', 'Halteres'), H('supino-inclinado-halter', 'Supino inclinado com halteres', 'Peito', 'Halteres'),
  H('crucifixo-halter', 'Crucifixo com halteres', 'Peito', 'Halteres'), H('agachamento-goblet', 'Agachamento goblet', 'Quadríceps', 'Halteres'),
  H('adutora', 'Cadeira adutora', 'Glúteos', 'Máquina'), H('abdutora', 'Cadeira abdutora', 'Glúteos', 'Máquina'), H('ponte-gluteo', 'Ponte de glúteo', 'Glúteos', 'Peso corporal'),
  H('bicicleta-ar', 'Abdominal bicicleta', 'Abdomen', 'Peso corporal'), H('elevacao-pernas', 'Elevação de pernas', 'Abdomen', 'Peso corporal'),
  H('prancha-lateral', 'Prancha lateral', 'Abdomen', 'Peso corporal'), H('rotacao-russa', 'Rotação russa', 'Abdomen', 'Peso corporal'), H('mountain-climber', 'Mountain climber', 'Abdomen', 'Peso corporal')
];

// Ids antigos que foram renomeados: treinos salvos continuam apontando para o exercício certo.
export const LEGACY_IDS = {
  'puxada-frontal': 'pulley-aberto', 'puxada-triangulo': 'pulley-fechado', 'remada-unilateral': 'remada-serrote',
  'crucifixo-maquina': 'voador-maquina', 'crossover': 'crossover-media', 'rosca-polia': 'rosca-direta-polia',
  'triceps-mergulho': 'triceps-banco', 'cadeira-flexora': 'mesa-flexora', 'panturrilha-pe': 'panturrilha-maquina',
  'remada-alta': 'remada-alta-barra', 'crucifixo-inverso': 'voador-invertido'
};

// Técnicas de intensificação. `block` = combina exercícios em sequência, sem descanso entre eles.
export const TECH = {
  normal:    { label: 'Normal',     block: false, tip: 'Séries tradicionais, com descanso entre elas.' },
  biset:     { label: 'Bi-set',     block: true,  tip: 'Dois exercícios do mesmo grupo muscular, um logo após o outro. Descanse só depois do 2º.' },
  triset:    { label: 'Tri-set',    block: true,  tip: 'Três exercícios do mesmo grupo muscular em sequência. Descanse só depois do 3º.' },
  superset:  { label: 'Super-set',  block: true,  tip: 'Dois exercícios de músculos opostos (ex.: bíceps e tríceps) sem descanso entre eles.' },
  dropset:   { label: 'Drop-set',   block: false, tip: 'Ao chegar perto da falha, reduza a carga em 20–30% e continue sem pausa, 2 a 3 vezes.' },
  restpause: { label: 'Rest-pause', block: false, tip: 'Série até perto da falha, descanse 15–20 s e faça mais repetições com a mesma carga. Repita 2 vezes.' },
  piramide:  { label: 'Pirâmide',   block: false, tip: 'A cada série, aumente a carga e reduza as repetições (ex.: 12, 10, 8, 6).' }
};
export const BLOCK_TECHS = Object.keys(TECH).filter(k => TECH[k].block);

const P = (id, sets, reps, rest = 60, tech = 'normal', link = false) => ({ id, sets, reps, rest, tech, link });

export const presetWorkouts = [
  { id: 'fullbody-a', name: 'Corpo todo A', focus: 'Corpo todo', level: 'Iniciante', icon: '✳︎',
    items: [P('agachamento-livre', 3, 12), P('flexao', 3, 10), P('remada-baixa', 3, 12), P('hip-thrust', 3, 12), P('prancha', 3, 30)] },
  { id: 'superiores', name: 'Superiores básico', focus: 'Peito, costas, ombros e braços', level: 'Iniciante', icon: '↗︎',
    items: [P('supino-maquina', 3, 12), P('pulley-aberto', 3, 12), P('desenvolvimento-maquina', 3, 12), P('rosca-direta', 3, 12), P('triceps-pulley', 3, 12)] },
  { id: 'inferiores', name: 'Inferiores básico', focus: 'Pernas e glúteos', level: 'Iniciante', icon: '↘︎',
    items: [P('agachamento-livre', 3, 12), P('leg-press', 3, 12), P('extensora', 3, 12), P('mesa-flexora', 3, 12), P('panturrilha-maquina', 3, 15)] },
  { id: 'abc-a', name: 'ABC · A — Peito e tríceps', focus: 'Peito e tríceps', level: 'Iniciante', icon: 'A',
    items: [P('supino-reto', 4, 10, 75), P('supino-inclinado', 3, 10, 75), P('voador-maquina', 3, 12), P('triceps-pulley', 3, 12), P('triceps-corda', 3, 12)] },
  { id: 'abc-b', name: 'ABC · B — Costas e bíceps', focus: 'Costas e bíceps', level: 'Iniciante', icon: 'B',
    items: [P('pulley-aberto', 4, 10, 75), P('remada-baixa', 3, 10, 75), P('remada-serrote', 3, 10), P('rosca-direta', 3, 12), P('rosca-martelo', 3, 12)] },
  { id: 'abc-c', name: 'ABC · C — Pernas e ombros', focus: 'Pernas e ombros', level: 'Iniciante', icon: 'C',
    items: [P('leg-press', 4, 12, 90), P('extensora', 3, 12), P('mesa-flexora', 3, 12), P('panturrilha-maquina', 3, 15), P('desenvolvimento-maquina', 3, 12), P('elevacao-lateral', 3, 12)] },
  { id: 'super-superiores', name: 'Superiores com super-set', focus: 'Peito, costas e braços', level: 'Intermediário', icon: '⚡︎',
    items: [P('supino-reto', 4, 8, 75, 'superset'), P('remada-curvada', 4, 8, 75, 'normal', true),
            P('rosca-alternada', 3, 10, 60, 'superset'), P('triceps-testa', 3, 10, 60, 'normal', true),
            P('elevacao-lateral', 3, 15, 45, 'dropset')] },
  { id: 'triset-ombros', name: 'Ombros com tri-set', focus: 'Ombros e trapézio', level: 'Intermediário', icon: '◈',
    items: [P('desenvolvimento', 4, 10, 75), P('elevacao-lateral', 3, 12, 90, 'triset'), P('elevacao-frontal', 3, 12, 90, 'normal', true),
            P('voador-invertido', 3, 12, 90, 'normal', true), P('encolhimento', 3, 12)] },
  { id: 'intensivo-pernas', name: 'Pernas intensivo', focus: 'Pernas e glúteos', level: 'Intermediário', icon: '▲',
    items: [P('agachamento-barra', 4, 8, 90, 'piramide'), P('leg-press', 3, 12, 90, 'restpause'),
            P('extensora', 3, 12, 60, 'superset'), P('mesa-flexora', 3, 12, 60, 'normal', true),
            P('hip-thrust', 3, 10, 75), P('panturrilha-maquina', 4, 15, 45, 'dropset')] },
  { id: 'casa', name: 'Treino em casa', focus: 'Sem equipamento', level: 'Iniciante', icon: '⌂',
    items: [P('agachamento-livre', 3, 15), P('flexao', 3, 10), P('passada', 3, 12), P('flexao-diamante', 3, 8), P('abdominal', 3, 15), P('panturrilha', 3, 20)] }
];

export const stretches = {
  superiores: [['Rotação de ombros', 'Faça círculos lentos para frente e para trás, sem forçar.', '2 × 20 s'], ['Peitoral na parede', 'Apoie a mão na parede e gire o tronco suavemente para o lado oposto.', '2 × 20 s cada lado'], ['Mobilidade de punhos', 'Faça círculos com os punhos e estenda cada mão com leve pressão.', '2 × 15 s'], ['Abraço de costas', 'Entrelace as mãos à frente e afaste as escápulas com suavidade.', '2 × 20 s']],
  inferiores: [['Mobilidade de quadril', 'Faça círculos lentos com o quadril, mantendo o tronco estável.', '2 × 20 s'], ['Balanço de pernas', 'Segure em um apoio e balance a perna para frente e para trás.', '10 cada lado'], ['Agachamento com apoio', 'Segure em algo firme e faça agachamentos curtos e confortáveis.', '2 × 8 repetições'], ['Alongamento de panturrilha', 'Apoie as mãos na parede e leve um pé para trás mantendo o calcanhar no chão.', '2 × 20 s cada lado']]
};

export const trophyDefaults = [{ id: 'bronze', name: 'Bronze', days: 3, image: '🥉' }, { id: 'prata', name: 'Prata', days: 5, image: '🥈' }, { id: 'ouro', name: 'Ouro', days: 7, image: '🥇' }, { id: 'safira', name: 'Safira', days: 15, image: '💠' }, { id: 'esmeralda', name: 'Esmeralda', days: 21, image: '💚' }, { id: 'rubi', name: 'Rubi', days: 28, image: '❤️' }, { id: 'diamante', name: 'Diamante', days: 30, image: '💎' }];
