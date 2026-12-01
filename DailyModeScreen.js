import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View, TouchableOpacity } from 'react-native';

function getLocalDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function stringToSeed(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function createRng(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randInt(rng, min, max) {
  return Math.floor(rng() * (max - min + 1)) + min;
}

function shuffleWithRng(items, rng) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function gerarPerguntasDoDia(dateKey, quantidade = 3) {
  const rng = createRng(stringToSeed(dateKey));
  const perguntas = [];

  for (let i = 0; i < quantidade; i++) {
    const operador = rng() < 0.5 ? '+' : '-';
    let n1, n2, resp;

    if (operador === '+') {
      n1 = randInt(rng, 12, 75);
      n2 = randInt(rng, 8, 45);
      resp = n1 + n2;
    } else {
      n1 = randInt(rng, 30, 99);
      n2 = randInt(rng, 10, n1 - 5);
      resp = n1 - n2;
    }

    const distratores = new Set();
    const offsets = shuffleWithRng([-10, -5, -3, -2, 2, 3, 5, 10], rng);

    for (const delta of offsets) {
      const candidato = resp + delta;
      if (candidato >= 0 && candidato !== resp) {
        distratores.add(candidato);
      }
      if (distratores.size === 2) break;
    }

    let fallback = 1;
    while (distratores.size < 2) {
      const candidato = resp + fallback;
      if (candidato !== resp) distratores.add(candidato);
      fallback += 1;
    }

    const op = shuffleWithRng([resp, ...distratores], rng);
    perguntas.push({ n1, n2, operador, resp, op });
  }

  return perguntas;
}

export default function DailyModeScreen({ navigation }) {
  const agora = new Date();
  const hoje = agora.toLocaleDateString('pt-BR');
  const dateKey = getLocalDateKey(agora);

  const [estagio, setEstagio] = useState('inicio');
  const [perguntaAtual, setPerguntaAtual] = useState(0);

  const perguntasDoDia = useMemo(() => gerarPerguntasDoDia(dateKey, 3), [dateKey]);

  const iniciarDesafio = () => {
    setPerguntaAtual(0);
    setEstagio('pergunta');
  };

  const responder = (opcao) => {
    const q = perguntasDoDia[perguntaAtual];
    if (opcao === q.resp) {
      if (perguntaAtual + 1 < perguntasDoDia.length) {
        setPerguntaAtual(prev => prev + 1);
      } else {
        setEstagio('vitoria');
      }
    } else {
      setEstagio('derrota');
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.botaoVoltar} onPress={() => navigation.navigate('Home')}>
          <Text style={styles.textoBotaoVoltar}>← Menu</Text>
        </TouchableOpacity>
        <Text style={styles.dataTexto}>📅 Desafio de Hoje: {hoje}</Text>
      </View>

      <View style={styles.conteudo}>
        {estagio === 'inicio' && (
          <View style={styles.card}>
            <Text style={styles.titulo}>Desafio Diário 🌟</Text>
            <Text style={styles.descricao}>
              Resolva a sequência especial do dia para manter sua ofensiva! Apenas 3 questões.
            </Text>
            <TouchableOpacity style={styles.botaoIniciar} onPress={iniciarDesafio}>
              <Text style={styles.textoBotao}>Começar Desafio</Text>
            </TouchableOpacity>
          </View>
        )}

        {estagio === 'pergunta' && (
          <View style={styles.card}>
            <Text style={styles.subtitulo}>Questão {perguntaAtual + 1} de {perguntasDoDia.length}</Text>
            <Text style={styles.pergunta}>
              Quanto é {perguntasDoDia[perguntaAtual].n1} {perguntasDoDia[perguntaAtual].operador} {perguntasDoDia[perguntaAtual].n2}?
            </Text>

            <View style={styles.opcoesContainer}>
              {perguntasDoDia[perguntaAtual].op.map((op, idx) => (
                <TouchableOpacity key={idx} style={styles.botaoOpcao} onPress={() => responder(op)}>
                  <Text style={styles.textoOpcao}>{op}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {estagio === 'vitoria' && (
          <View style={styles.card}>
            <Text style={styles.emojiGeral}>🏆</Text>
            <Text style={styles.tituloVitoria}>Desafio Concluído!</Text>
            <Text style={styles.descricao}>Você completou o Desafio Diário de hoje ({hoje}) com perfeição!</Text>
            <TouchableOpacity style={styles.botaoVoltarMenu} onPress={() => navigation.navigate('Home')}>
              <Text style={styles.textoBotao}>Voltar ao Menu</Text>
            </TouchableOpacity>
          </View>
        )}

        {estagio === 'derrota' && (
          <View style={styles.card}>
            <Text style={styles.emojiGeral}>💥</Text>
            <Text style={styles.tituloDerrota}>Não foi desta vez!</Text>
            <Text style={styles.descricao}>Você errou uma resposta. Tente novamente!</Text>
            <TouchableOpacity style={styles.botaoIniciar} onPress={iniciarDesafio}>
              <Text style={styles.textoBotao}>Tentar Novamente</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#2c3e50', paddingTop: 40 },
  header: {
    paddingHorizontal: 15,
    paddingBottom: 15,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.1)',
  },
  botaoVoltar: { backgroundColor: '#34495e', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 6 },
  textoBotaoVoltar: { color: '#fff', fontWeight: 'bold' },
  dataTexto: { color: '#f1c40f', fontWeight: 'bold', fontSize: 14 },
  conteudo: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  card: { backgroundColor: '#34495e', padding: 25, borderRadius: 16, width: '100%', alignItems: 'center', elevation: 5 },
  titulo: { fontSize: 24, fontWeight: 'bold', color: '#f1c40f', marginBottom: 10 },
  subtitulo: { fontSize: 16, color: '#bdc3c7', marginBottom: 10 },
  pergunta: { fontSize: 28, fontWeight: 'bold', color: '#fff', marginVertical: 20, textAlign: 'center' },
  descricao: { fontSize: 16, color: '#ecf0f1', textAlignItems: 'center', marginBottom: 20, lineHeight: 22 },
  opcoesContainer: { width: '100%' },
  botaoOpcao: { backgroundColor: '#1abc9c', paddingVertical: 14, borderRadius: 10, alignItems: 'center', marginVertical: 6 },
  textoOpcao: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  botaoIniciar: { backgroundColor: '#e67e22', paddingVertical: 14, paddingHorizontal: 25, borderRadius: 10, width: '100%', alignItems: 'center' },
  botaoVoltarMenu: { backgroundColor: '#2ecc71', paddingVertical: 14, paddingHorizontal: 25, borderRadius: 10, width: '100%', alignItems: 'center' },
  textoBotao: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  emojiGeral: { fontSize: 50, marginBottom: 10 },
  tituloVitoria: { fontSize: 24, fontWeight: 'bold', color: '#2ecc71', marginBottom: 10 },
  tituloDerrota: { fontSize: 24, fontWeight: 'bold', color: '#e74c3c', marginBottom: 10 },
});