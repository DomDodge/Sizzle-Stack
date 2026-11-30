import { StyleSheet, View } from 'react-native';
import { Ingredient, useColors, useSettings } from '../../context/recipe_context';
import { formatIngredient } from '../../utils/ingredients';
import { AppText } from '../AppText';

export default function IngredientList({ ingredients }: { ingredients: Ingredient[] }) {
  const borderColor = useColors().text;
  const { units } = useSettings().settings;
  return (
    <View role="list" style={[styles.list, { borderColor }]}>
      {ingredients.map((ing, idx) => (
        <View style={[styles.row, { borderColor }]} key={idx}>
          <AppText>{formatIngredient(ing, units)}</AppText>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    borderTopWidth: 2,
  },
  row: {
    height: 30,
    width: '100%',
    justifyContent: 'center',
  },
});
