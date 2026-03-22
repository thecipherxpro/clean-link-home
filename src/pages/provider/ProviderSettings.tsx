import EditProfileSheet from '@/components/EditProfileSheet';
import { useNavigate } from 'react-router-dom';

const ProviderSettings = () => {
  const navigate = useNavigate();
  return <EditProfileSheet onClose={() => navigate(-1)} />;
};

export default ProviderSettings;
