import { Pressable, Text, TextInput, View } from 'react-native';
import { AnswerValue, Question as QuestionData } from '../../lib/survey';
import styles from './styles';

type QuestionProps = {
  question: QuestionData;
  value: AnswerValue;
  error?: string;
  onChange: (value: AnswerValue) => void;
};

type OptionProps = {
  label: string;
  selected: boolean;
  multi?: boolean;
  onPress: () => void;
};

function Option({ label, selected, multi, onPress }: OptionProps) {
  const mark = multi ? (selected ? '☑' : '☐') : selected ? '●' : '○';
  return (
    <Pressable
      onPress={onPress}
      style={styles.optionRow}
      accessibilityLabel={label}
      accessibilityRole={multi ? 'checkbox' : 'radio'}
      accessibilityState={{ checked: selected }}
    >
      <Text style={styles.option}>
        {mark} {label}
      </Text>
    </Pressable>
  );
}

function Question({ question, value, error, onChange }: QuestionProps) {
  const text = typeof value === 'string' ? value : '';
  const selectedList = Array.isArray(value) ? value : [];

  const toggle = (id: number) =>
    onChange(
      selectedList.includes(id)
        ? selectedList.filter(v => v !== id)
        : [...selectedList, id],
    );

  return (
    <View style={styles.question}>
      <Text style={styles.label}>{question.label}</Text>

      {question.type === 'text' && (
        <TextInput
          style={question.multiline ? styles.notes : styles.input}
          accessibilityLabel={question.label}
          multiline={question.multiline}
          value={text}
          onChangeText={onChange}
          maxLength={question.maxLength ?? 500}
        />
      )}

      {question.type === 'single' && (
        <View style={styles.options}>
          {question.options?.map(opt => (
            <Option
              key={opt.id}
              label={opt.label}
              selected={value === opt.id}
              // Tapping the chosen option again clears the answer
              onPress={() => onChange(value === opt.id ? undefined : opt.id)}
            />
          ))}
        </View>
      )}

      {question.type === 'multi' && (
        <View style={styles.options}>
          <Text style={styles.hint}>Check all that apply</Text>
          {question.options?.map(opt => (
            <Option
              key={opt.id}
              label={opt.label}
              multi
              selected={selectedList.includes(opt.id)}
              onPress={() => toggle(opt.id)}
            />
          ))}
        </View>
      )}

      {error && (
        <Text style={styles.error} accessibilityRole="alert">
          {error}
        </Text>
      )}
    </View>
  );
}

export default Question;
