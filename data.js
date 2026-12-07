// Base de dados do Thor's Hammer: exercícios, técnicas, treinos prontos, alongamentos e troféus.
// Campo `gif`: link do GIF de execução (vazio por padrão; preenchido na aba Gestão).

const X = (id, name, group, tool, level, detail, muscles = '') => ({
  id, name, group, tool, level, detail, muscles,
  equipment: tool === 'Peso corporal' ? 'Sem equipamento' : 'Equipamento',
  gif: ''
});

export const GROUPS = ['Peito', 'Costas', 'Ombros', 'Bíceps', 'Tríceps', 'Pernas', 'Core', 'Cardio'];
export const TOOLS = ['Peso corporal', 'Halteres', 'Barra', 'Máquina', 'Polia', 'Corda'];

export const baseExercises = [
  // PEITO
  X('supino-reto', 'Supino reto', 'Peito', 'Barra', 'Intermediário', 'Deite com as escápulas firmes no banco e os pés no chão. Desça a barra até o peito e empurre sem tirar o quadril do banco.', 'Peitoral, tríceps, ombro anterior'),
  X('supino-reto-halter', 'Supino reto com halteres', 'Peito', 'Halteres', 'Iniciante', 'Desça os halteres ao lado do peito com os cotovelos a cerca de 45° do tronco e empurre para cima.', 'Peitoral, tríceps'),
  X('supino-inclinado-halter', 'Supino inclinado com halteres', 'Peito', 'Halteres', 'Intermediário', 'Banco a 30–45°. Empurre os halteres em linha sobre a parte alta do peito, sem arquear a lombar.', 'Peitoral superior, ombro'),
  X('supino-maquina', 'Supino na máquina', 'Peito', 'Máquina', 'Iniciante', 'Ajuste o banco para que as pegadas fiquem na altura do meio do peito e empurre de forma controlada.', 'Peitoral, tríceps'),
  X('crucifixo-maquina', 'Crucifixo na máquina (peck deck)', 'Peito', 'Máquina', 'Iniciante', 'Cotovelos levemente flexionados: junte os braços à frente e volte devagar, sentindo o peito alongar.', 'Peitoral'),
  X('crucifixo-halter', 'Crucifixo com halteres', 'Peito', 'Halteres', 'Intermediário', 'Abra os braços em arco com os cotovelos semiflexionados e feche contraindo o peito.', 'Peitoral'),
  X('crossover', 'Crossover na polia', 'Peito', 'Polia', 'Intermediário', 'Em pé, no centro das polias, traga as mãos à frente do corpo em arco, com o tronco levemente inclinado.', 'Peitoral'),
  X('flexao', 'Flexão de braço', 'Peito', 'Peso corporal', 'Iniciante', 'Mantenha o corpo alinhado e desça o peito com controle. Apoie os joelhos para adaptar.', 'Peitoral, tríceps, core'),
  X('flexao-inclinada', 'Flexão inclinada', 'Peito', 'Peso corporal', 'Iniciante', 'Apoie as mãos em um banco ou barra alta: quanto mais alto o apoio, mais fácil. Corpo alinhado.', 'Peitoral, tríceps'),
  X('paralelas', 'Mergulho nas paralelas', 'Peito', 'Peso corporal', 'Intermediário', 'Incline o tronco à frente e desça até os ombros ficarem na altura dos cotovelos, sem forçar o ombro.', 'Peitoral inferior, tríceps'),
  // COSTAS
  X('puxada-frontal', 'Puxada frontal', 'Costas', 'Polia', 'Iniciante', 'Puxe a barra até a altura da clavícula levando os cotovelos para baixo, sem balançar o tronco.', 'Dorsal, bíceps'),
  X('puxada-triangulo', 'Puxada com triângulo', 'Costas', 'Polia', 'Iniciante', 'Pegada neutra: puxe em direção ao peito mantendo o tórax aberto e os ombros longe das orelhas.', 'Dorsal, bíceps'),
  X('remada-baixa', 'Remada baixa na polia', 'Costas', 'Polia', 'Iniciante', 'Sentado, puxe o triângulo até o abdômen com a coluna ereta e junte as escápulas no final.', 'Dorsal, romboides'),
  X('remada-maquina', 'Remada na máquina', 'Costas', 'Máquina', 'Iniciante', 'Apoie o peito no suporte e puxe os cotovelos para trás, apertando as costas.', 'Dorsal, romboides'),
  X('remada-curvada', 'Remada curvada', 'Costas', 'Barra', 'Intermediário', 'Incline o tronco com a coluna neutra e traga a carga em direção ao abdômen.', 'Dorsal, lombar, bíceps'),
  X('remada-unilateral', 'Remada unilateral com halter', 'Costas', 'Halteres', 'Iniciante', 'Apoie joelho e mão no banco; puxe o halter em direção ao quadril com o tronco estável.', 'Dorsal, bíceps'),
  X('remada-mochila', 'Remada com mochila', 'Costas', 'Peso corporal', 'Iniciante', 'Use uma mochila firme como carga, incline o tronco e puxe os cotovelos para trás.', 'Dorsal'),
  X('barra-fixa', 'Barra fixa', 'Costas', 'Peso corporal', 'Intermediário', 'Pegada um pouco mais larga que os ombros; suba até o queixo passar a barra, sem balançar.', 'Dorsal, bíceps'),
  X('barra-assistida', 'Barra assistida (máquina)', 'Costas', 'Máquina', 'Iniciante', 'Use o contrapeso para ajudar na subida e reduza a ajuda conforme evoluir.', 'Dorsal, bíceps'),
  X('pulldown', 'Pulldown com braços retos', 'Costas', 'Polia', 'Intermediário', 'Braços quase estendidos: desça a barra até as coxas com foco nas costas, não nos braços.', 'Dorsal'),
  X('hiperextensao', 'Hiperextensão lombar', 'Costas', 'Peso corporal', 'Iniciante', 'No banco romano, desça o tronco com controle e suba até alinhar com as pernas, sem hiperestender.', 'Lombar, glúteos'),
  // OMBROS
  X('desenvolvimento', 'Desenvolvimento com halteres', 'Ombros', 'Halteres', 'Intermediário', 'Empurre os halteres acima da cabeça sem arquear a lombar.', 'Deltoides, tríceps'),
  X('desenvolvimento-maquina', 'Desenvolvimento na máquina', 'Ombros', 'Máquina', 'Iniciante', 'Empurre as pegadas acima da cabeça sem encolher os ombros em direção às orelhas.', 'Deltoides, tríceps'),
  X('elevacao-lateral', 'Elevação lateral', 'Ombros', 'Halteres', 'Iniciante', 'Eleve os braços até a altura dos ombros com os cotovelos levemente flexionados e desça devagar.', 'Deltoide lateral'),
  X('elevacao-frontal', 'Elevação frontal', 'Ombros', 'Halteres', 'Iniciante', 'Eleve o halter à frente até a altura dos ombros, sem balançar o corpo.', 'Deltoide anterior'),
  X('crucifixo-inverso', 'Crucifixo inverso', 'Ombros', 'Máquina', 'Iniciante', 'Com o peito apoiado, abra os braços para trás focando a parte posterior do ombro.', 'Deltoide posterior'),
  X('remada-alta', 'Remada alta', 'Ombros', 'Barra', 'Intermediário', 'Puxe a barra rente ao corpo até a altura do peito, com os cotovelos acima das mãos.', 'Deltoides, trapézio'),
  X('face-pull', 'Face pull', 'Ombros', 'Corda', 'Intermediário', 'Puxe a corda em direção ao rosto abrindo os cotovelos. Ótimo para postura e ombro posterior.', 'Deltoide posterior, trapézio'),
  X('encolhimento', 'Encolhimento de ombros', 'Ombros', 'Halteres', 'Iniciante', 'Eleve os ombros em direção às orelhas, pause e desça sem girar os ombros.', 'Trapézio'),
  X('pike-pushup', 'Flexão pike', 'Ombros', 'Peso corporal', 'Intermediário', 'Eleve o quadril e flexione os cotovelos levando a cabeça em direção ao chão.', 'Deltoides, tríceps'),
  // BÍCEPS
  X('rosca-direta', 'Rosca direta', 'Bíceps', 'Barra', 'Iniciante', 'Mantenha os cotovelos próximos ao tronco e evite balançar o corpo.', 'Bíceps'),
  X('rosca-alternada', 'Rosca alternada', 'Bíceps', 'Halteres', 'Iniciante', 'Alterne os braços girando o punho durante a subida e desça sem soltar a carga.', 'Bíceps'),
  X('rosca-martelo', 'Rosca martelo', 'Bíceps', 'Halteres', 'Iniciante', 'Pegada neutra, com os polegares para cima. Trabalha bíceps e braquiorradial.', 'Bíceps, antebraço'),
  X('rosca-scott', 'Rosca Scott', 'Bíceps', 'Máquina', 'Intermediário', 'Braços apoiados no banco; controle a descida e evite estender totalmente no fim.', 'Bíceps'),
  X('rosca-polia', 'Rosca na polia', 'Bíceps', 'Polia', 'Iniciante', 'Cotovelos fixos ao lado do corpo, aproveitando a tensão constante da polia.', 'Bíceps'),
  X('rosca-concentrada', 'Rosca concentrada', 'Bíceps', 'Halteres', 'Iniciante', 'Sentado, apoie o cotovelo na parte interna da coxa e suba o halter devagar.', 'Bíceps'),
  // TRÍCEPS
  X('triceps-pulley', 'Tríceps pulley (barra)', 'Tríceps', 'Polia', 'Iniciante', 'Cotovelos junto ao corpo: estenda os antebraços até o final sem mover os ombros.', 'Tríceps'),
  X('triceps-corda', 'Tríceps na corda', 'Tríceps', 'Corda', 'Iniciante', 'No final do movimento, abra a corda para os lados para contrair mais.', 'Tríceps'),
  X('triceps-testa', 'Tríceps testa', 'Tríceps', 'Barra', 'Intermediário', 'Deitado, flexione só os cotovelos levando a barra em direção à testa e estenda.', 'Tríceps'),
  X('triceps-frances', 'Tríceps francês', 'Tríceps', 'Halteres', 'Intermediário', 'Com o halter atrás da cabeça, estenda os cotovelos mantendo-os apontados para cima.', 'Tríceps'),
  X('triceps-mergulho', 'Mergulho de tríceps no banco', 'Tríceps', 'Peso corporal', 'Iniciante', 'Apoie as mãos em uma superfície firme e flexione os cotovelos sem elevar os ombros.', 'Tríceps'),
  X('triceps-coice', 'Tríceps coice', 'Tríceps', 'Halteres', 'Iniciante', 'Tronco inclinado, cotovelo fixo junto ao corpo: estenda o antebraço para trás.', 'Tríceps'),
  X('supino-fechado', 'Supino fechado', 'Tríceps', 'Barra', 'Intermediário', 'Pegada na largura dos ombros e cotovelos próximos ao corpo ao descer a barra.', 'Tríceps, peitoral'),
  // PERNAS
  X('agachamento-livre', 'Agachamento livre', 'Pernas', 'Peso corporal', 'Iniciante', 'Leve o quadril para trás, acompanhe os joelhos na direção dos pés e mantenha o tronco firme.', 'Quadríceps, glúteos'),
  X('agachamento-goblet', 'Agachamento goblet', 'Pernas', 'Halteres', 'Iniciante', 'Segure o halter junto ao peito, agache com o tronco ereto e joelhos alinhados com os pés.', 'Quadríceps, glúteos'),
  X('agachamento-barra', 'Agachamento com barra', 'Pernas', 'Barra', 'Intermediário', 'Barra apoiada nas costas, tronco firme; desça até onde a mobilidade permitir com coluna neutra.', 'Quadríceps, glúteos, lombar'),
  X('agachamento-hack', 'Agachamento hack', 'Pernas', 'Máquina', 'Intermediário', 'Costas apoiadas, pés na largura dos ombros; desça com controle e suba empurrando o chão.', 'Quadríceps'),
  X('leg-press', 'Leg press', 'Pernas', 'Máquina', 'Iniciante', 'Desça até onde sua mobilidade permitir sem tirar o quadril do encosto.', 'Quadríceps, glúteos'),
  X('extensora', 'Cadeira extensora', 'Pernas', 'Máquina', 'Iniciante', 'Estenda os joelhos sem bater a carga e desça devagar.', 'Quadríceps'),
  X('mesa-flexora', 'Mesa flexora', 'Pernas', 'Máquina', 'Iniciante', 'Deitado, flexione os joelhos levando os calcanhares em direção aos glúteos, sem tirar o quadril do banco.', 'Posterior de coxa'),
  X('cadeira-flexora', 'Cadeira flexora', 'Pernas', 'Máquina', 'Iniciante', 'Sentado, flexione os joelhos puxando a carga para baixo e volte devagar.', 'Posterior de coxa'),
  X('stiff', 'Levantamento terra romeno (stiff)', 'Pernas', 'Barra', 'Intermediário', 'Leve o quadril para trás com a coluna neutra e os joelhos levemente flexionados.', 'Posterior de coxa, glúteos, lombar'),
  X('afundo', 'Afundo', 'Pernas', 'Halteres', 'Iniciante', 'Dê um passo à frente e desça o joelho de trás em direção ao chão, com o tronco ereto.', 'Quadríceps, glúteos'),
  X('bulgaro', 'Agachamento búlgaro', 'Pernas', 'Halteres', 'Intermediário', 'Pé de trás apoiado no banco; desça com o tronco levemente inclinado e o joelho alinhado.', 'Quadríceps, glúteos'),
  X('adutora', 'Cadeira adutora', 'Pernas', 'Máquina', 'Iniciante', 'Feche as pernas de forma controlada, sem usar impulso.', 'Adutores'),
  X('abdutora', 'Cadeira abdutora', 'Pernas', 'Máquina', 'Iniciante', 'Abra as pernas contra a resistência e volte devagar, mantendo o tronco apoiado.', 'Glúteo médio'),
  X('hip-thrust', 'Elevação pélvica com barra (hip thrust)', 'Pernas', 'Barra', 'Intermediário', 'Costas apoiadas no banco: suba o quadril até alinhar tronco e coxas, apertando os glúteos.', 'Glúteos'),
  X('ponte-gluteo', 'Ponte de glúteo', 'Pernas', 'Peso corporal', 'Iniciante', 'Empurre o chão com os pés e contraia os glúteos no topo do movimento.', 'Glúteos'),
  X('gluteo-polia', 'Glúteo na polia (coice)', 'Pernas', 'Polia', 'Iniciante', 'Com tornozeleira, estenda a perna para trás sem arquear a lombar.', 'Glúteos'),
  X('panturrilha', 'Elevação de panturrilha', 'Pernas', 'Peso corporal', 'Iniciante', 'Suba na ponta dos pés, pause brevemente e desça com controle.', 'Panturrilha'),
  X('panturrilha-pe', 'Panturrilha em pé (máquina)', 'Pernas', 'Máquina', 'Iniciante', 'Amplitude completa: desça o calcanhar alongando e suba o máximo que conseguir.', 'Panturrilha'),
  X('panturrilha-sentado', 'Panturrilha sentado', 'Pernas', 'Máquina', 'Iniciante', 'Joelhos a 90°, suba e desça com controle, pausando no topo.', 'Sóleo'),
  // CORE
  X('prancha', 'Prancha', 'Core', 'Peso corporal', 'Iniciante', 'Mantenha o abdômen contraído e o corpo alinhado da cabeça aos calcanhares.', 'Abdômen, core'),
  X('prancha-lateral', 'Prancha lateral', 'Core', 'Peso corporal', 'Iniciante', 'Apoie o antebraço no chão e eleve o quadril, mantendo o corpo em linha reta.', 'Oblíquos'),
  X('abdominal', 'Abdominal curto', 'Core', 'Peso corporal', 'Iniciante', 'Eleve os ombros do chão usando o abdômen, sem puxar o pescoço.', 'Reto abdominal'),
  X('abdominal-maquina', 'Abdominal na máquina', 'Core', 'Máquina', 'Iniciante', 'Flexione o tronco contraindo o abdômen, sem puxar com os braços.', 'Reto abdominal'),
  X('bicicleta-ar', 'Abdominal bicicleta', 'Core', 'Peso corporal', 'Iniciante', 'Alterne cotovelo e joelho opostos com movimento controlado.', 'Reto abdominal, oblíquos'),
  X('elevacao-pernas', 'Elevação de pernas', 'Core', 'Peso corporal', 'Intermediário', 'Eleve as pernas sem balançar e mantenha a lombar estável.', 'Abdômen inferior'),
  X('rotacao-russa', 'Rotação russa', 'Core', 'Peso corporal', 'Intermediário', 'Sentado com o tronco inclinado, gire de um lado ao outro com os pés elevados ou apoiados.', 'Oblíquos'),
  X('mountain-climber', 'Mountain climber', 'Core', 'Peso corporal', 'Intermediário', 'Em posição de prancha alta, traga os joelhos ao peito alternadamente em ritmo constante.', 'Core, cardio'),
  // CARDIO
  X('polichinelo', 'Polichinelo', 'Cardio', 'Peso corporal', 'Iniciante', 'Aterre suavemente e ajuste a amplitude ao seu condicionamento.', 'Corpo todo'),
  X('bike', 'Bicicleta ergométrica', 'Cardio', 'Máquina', 'Iniciante', 'Mantenha um ritmo confortável e ajuste o banco para pedalar sem estender demais os joelhos.', 'Pernas, cardio'),
  X('esteira', 'Caminhada na esteira', 'Cardio', 'Máquina', 'Iniciante', 'Comece em ritmo confortável e aumente a inclinação ou velocidade gradualmente.', 'Pernas, cardio'),
  X('eliptico', 'Elíptico', 'Cardio', 'Máquina', 'Iniciante', 'Postura ereta, passadas fluidas e braços acompanhando o movimento.', 'Corpo todo, cardio'),
  X('corda', 'Pular corda', 'Cardio', 'Corda', 'Intermediário', 'Saltos pequenos, punhos fazendo o giro e aterrissagem suave nas pontas dos pés.', 'Panturrilha, cardio'),
  X('remo-ergometro', 'Remo ergométrico', 'Cardio', 'Máquina', 'Intermediário', 'Empurre com as pernas, depois incline o tronco e puxe com os braços; volte na ordem inversa.', 'Corpo todo, cardio'),
  X('escada', 'Simulador de escada', 'Cardio', 'Máquina', 'Iniciante', 'Passos completos, sem apoiar o peso do corpo nas mãos.', 'Pernas, glúteos, cardio')
];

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
  { id: 'fullbody-a', name: 'Corpo todo A', focus: 'Corpo todo', level: 'Iniciante', icon: '✳',
    items: [P('agachamento-livre', 3, 12), P('flexao', 3, 10), P('remada-mochila', 3, 12), P('ponte-gluteo', 3, 15), P('prancha', 3, 30)] },
  { id: 'superiores', name: 'Superiores básico', focus: 'Peito, costas, ombros e braços', level: 'Iniciante', icon: '↗',
    items: [P('supino-maquina', 3, 12), P('puxada-frontal', 3, 12), P('desenvolvimento-maquina', 3, 12), P('rosca-direta', 3, 12), P('triceps-pulley', 3, 12)] },
  { id: 'inferiores', name: 'Inferiores básico', focus: 'Pernas e glúteos', level: 'Iniciante', icon: '↘',
    items: [P('agachamento-goblet', 3, 12), P('leg-press', 3, 12), P('extensora', 3, 12), P('mesa-flexora', 3, 12), P('panturrilha-pe', 3, 15)] },
  { id: 'abc-a', name: 'ABC · A — Peito e tríceps', focus: 'Peito e tríceps', level: 'Iniciante', icon: 'A',
    items: [P('supino-reto-halter', 4, 10, 75), P('supino-inclinado-halter', 3, 10, 75), P('crucifixo-maquina', 3, 12), P('triceps-pulley', 3, 12), P('triceps-corda', 3, 12)] },
  { id: 'abc-b', name: 'ABC · B — Costas e bíceps', focus: 'Costas e bíceps', level: 'Iniciante', icon: 'B',
    items: [P('puxada-frontal', 4, 10, 75), P('remada-baixa', 3, 10, 75), P('remada-unilateral', 3, 10), P('rosca-direta', 3, 12), P('rosca-martelo', 3, 12)] },
  { id: 'abc-c', name: 'ABC · C — Pernas e ombros', focus: 'Pernas e ombros', level: 'Iniciante', icon: 'C',
    items: [P('leg-press', 4, 12, 90), P('extensora', 3, 12), P('mesa-flexora', 3, 12), P('panturrilha-pe', 3, 15), P('desenvolvimento-maquina', 3, 12), P('elevacao-lateral', 3, 12)] },
  { id: 'super-superiores', name: 'Superiores com super-set', focus: 'Peito, costas e braços', level: 'Intermediário', icon: '⚡',
    items: [P('supino-reto', 4, 8, 75, 'superset'), P('remada-curvada', 4, 8, 75, 'normal', true),
            P('rosca-alternada', 3, 10, 60, 'superset'), P('triceps-testa', 3, 10, 60, 'normal', true),
            P('elevacao-lateral', 3, 15, 45, 'dropset')] },
  { id: 'triset-ombros', name: 'Ombros com tri-set', focus: 'Ombros e trapézio', level: 'Intermediário', icon: '◈',
    items: [P('desenvolvimento', 4, 10, 75), P('elevacao-lateral', 3, 12, 90, 'triset'), P('elevacao-frontal', 3, 12, 90, 'normal', true),
            P('crucifixo-inverso', 3, 12, 90, 'normal', true), P('encolhimento', 3, 12)] },
  { id: 'intensivo-pernas', name: 'Pernas intensivo', focus: 'Pernas e glúteos', level: 'Intermediário', icon: '▲',
    items: [P('agachamento-barra', 4, 8, 90, 'piramide'), P('leg-press', 3, 12, 90, 'restpause'),
            P('extensora', 3, 12, 60, 'superset'), P('mesa-flexora', 3, 12, 60, 'normal', true),
            P('hip-thrust', 3, 10, 75), P('panturrilha-pe', 4, 15, 45, 'dropset')] },
  { id: 'casa', name: 'Treino em casa', focus: 'Sem equipamento', level: 'Iniciante', icon: '⌂',
    items: [P('agachamento-livre', 3, 15), P('flexao', 3, 10), P('ponte-gluteo', 3, 15), P('pike-pushup', 3, 8), P('abdominal', 3, 15)] }
];

export const stretches = {
  superiores: [['Rotação de ombros', 'Faça círculos lentos para frente e para trás, sem forçar.', '2 × 20 s'], ['Peitoral na parede', 'Apoie a mão na parede e gire o tronco suavemente para o lado oposto.', '2 × 20 s cada lado'], ['Mobilidade de punhos', 'Faça círculos com os punhos e estenda cada mão com leve pressão.', '2 × 15 s'], ['Abraço de costas', 'Entrelace as mãos à frente e afaste as escápulas com suavidade.', '2 × 20 s']],
  inferiores: [['Mobilidade de quadril', 'Faça círculos lentos com o quadril, mantendo o tronco estável.', '2 × 20 s'], ['Balanço de pernas', 'Segure em um apoio e balance a perna para frente e para trás.', '10 cada lado'], ['Agachamento com apoio', 'Segure em algo firme e faça agachamentos curtos e confortáveis.', '2 × 8 repetições'], ['Alongamento de panturrilha', 'Apoie as mãos na parede e leve um pé para trás mantendo o calcanhar no chão.', '2 × 20 s cada lado']]
};

export const trophyDefaults = [{ id: 'bronze', name: 'Bronze', days: 3, image: '🥉' }, { id: 'prata', name: 'Prata', days: 5, image: '🥈' }, { id: 'ouro', name: 'Ouro', days: 7, image: '🥇' }, { id: 'safira', name: 'Safira', days: 15, image: '💠' }, { id: 'esmeralda', name: 'Esmeralda', days: 21, image: '💚' }, { id: 'rubi', name: 'Rubi', days: 28, image: '❤️' }, { id: 'diamante', name: 'Diamante', days: 30, image: '💎' }];
