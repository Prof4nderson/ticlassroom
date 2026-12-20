import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Camera,
  Check,
  Loader2,
  MapPin,
  Save,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { Link } from "wouter";
import { startLogin } from "@/const";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

function onlyDigits(value: string) {
  return value.replace(/\D/g, "");
}

function maskCpf(value: string) {
  const digits = onlyDigits(value).slice(0, 11);
  return digits
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d{1,2})$/, "$1-$2");
}

function maskCep(value: string) {
  return onlyDigits(value)
    .slice(0, 8)
    .replace(/(\d{5})(\d)/, "$1-$2");
}

type ProfileForm = {
  name: string;
  avatarUrl: string | null;
  bio: string;
  cpf: string;
  phone: string;
  cep: string;
  addressStreet: string;
  addressNumber: string;
  addressComplement: string;
  addressNeighborhood: string;
  addressCity: string;
  addressState: string;
};

const emptyForm: ProfileForm = {
  name: "",
  avatarUrl: null,
  bio: "",
  cpf: "",
  phone: "",
  cep: "",
  addressStreet: "",
  addressNumber: "",
  addressComplement: "",
  addressNeighborhood: "",
  addressCity: "",
  addressState: "",
};

export default function MyData() {
  const { user, loading } = useAuth();
  const utils = trpc.useUtils();
  const updateProfile = trpc.profile.update.useMutation({
    onSuccess: updated => {
      utils.auth.me.setData(undefined, updated);
      toast.success("Seus dados foram atualizados.");
    },
    onError: error =>
      toast.error(error.message || "Não foi possível salvar os dados."),
  });
  const [form, setForm] = useState<ProfileForm>(emptyForm);
  const [cepLoading, setCepLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!user) return;
    setForm({
      name: user.name || "",
      avatarUrl: user.avatarUrl || null,
      bio: user.bio || "",
      cpf: user.cpf || "",
      phone: user.phone || "",
      cep: user.cep || "",
      addressStreet: user.addressStreet || "",
      addressNumber: user.addressNumber || "",
      addressComplement: user.addressComplement || "",
      addressNeighborhood: user.addressNeighborhood || "",
      addressCity: user.addressCity || "",
      addressState: user.addressState || "",
    });
  }, [user]);

  const update = <K extends keyof ProfileForm>(
    key: K,
    value: ProfileForm[K]
  ) => {
    setForm(current => ({ ...current, [key]: value }));
  };

  const searchCep = async () => {
    const cep = onlyDigits(form.cep);
    if (cep.length !== 8) {
      toast.error("Digite um CEP válido com 8 números.");
      return;
    }
    setCepLoading(true);
    try {
      const response = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
      const data = await response.json();
      if (data.erro) throw new Error("CEP não encontrado");
      setForm(current => ({
        ...current,
        addressStreet: data.logradouro || current.addressStreet,
        addressNeighborhood: data.bairro || current.addressNeighborhood,
        addressCity: data.localidade || current.addressCity,
        addressState: data.uf || current.addressState,
      }));
      toast.success("Endereço encontrado. Confira e complete o número.");
    } catch {
      toast.error(
        "Não encontramos esse CEP. Confira os números e tente novamente."
      );
    } finally {
      setCepLoading(false);
    }
  };

  const choosePhoto = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Escolha uma imagem JPG, PNG ou WebP.");
      return;
    }
    if (file.size > 1_800_000) {
      toast.error("A foto precisa ter no máximo 1,8 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => update("avatarUrl", String(reader.result));
    reader.readAsDataURL(file);
  };

  const save = (event: React.FormEvent) => {
    event.preventDefault();
    updateProfile.mutate({
      ...form,
      bio: form.bio || null,
      avatarUrl: form.avatarUrl,
      cpf: form.cpf || null,
      phone: form.phone || null,
      cep: form.cep || null,
      addressStreet: form.addressStreet || null,
      addressNumber: form.addressNumber || null,
      addressComplement: form.addressComplement || null,
      addressNeighborhood: form.addressNeighborhood || null,
      addressCity: form.addressCity || null,
      addressState: form.addressState || null,
    });
  };

  if (loading) {
    return (
      <div className="devpath-shell flex min-h-screen items-center justify-center text-white/60">
        <Loader2 className="animate-spin" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="devpath-shell flex min-h-screen items-center justify-center px-5">
        <div className="surface-card max-w-md p-8 text-center">
          <UserRound className="mx-auto mb-4 text-[var(--signal)]" size={30} />
          <h1 className="display text-3xl text-white">
            Seus dados, do seu jeito.
          </h1>
          <p className="mt-3 text-sm leading-6 text-white/60">
            Entre na sua conta para personalizar seu perfil e aparecer na sala
            de aula.
          </p>
          <Button className="btn-magic mt-6" onClick={() => startLogin()}>
            Entrar para continuar
          </Button>
        </div>
      </div>
    );
  }

  const initials =
    form.name
      .split(" ")
      .map(part => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "DP";

  return (
    <div className="devpath-shell min-h-screen">
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />
      <div className="grid-noise" />
      <header className="site-header">
        <div className="header-inner">
          <Link href="/" className="brand">
            <span className="brand-mark">
              <span />
            </span>
            <span className="brand-copy">
              <strong>DEVPATH</strong>
              <small>full stack java</small>
            </span>
          </Link>
          <Link href="/sala-de-aula" className="header-cta">
            Sala de aula <ArrowLeft className="rotate-180" size={15} />
          </Link>
        </div>
      </header>
      <main className="relative z-[1] mx-auto max-w-[1080px] px-5 pb-20 pt-12 lg:px-8">
        <div className="mb-10">
          <p className="eyebrow">
            <span className="eyebrow-dot" /> conta // espaço pessoal
          </p>
          <h1 className="display mt-3 text-5xl font-semibold text-white sm:text-7xl">
            Meus <span className="text-glow text-[var(--signal)]">dados.</span>
          </h1>
          <p className="mt-4 max-w-xl text-base leading-7 text-white/60">
            Personalize sua identidade na comunidade. Seu CPF e endereço ficam
            protegidos e nunca aparecem no chat.
          </p>
        </div>
        <form
          onSubmit={save}
          className="grid gap-6 lg:grid-cols-[.72fr_1.28fr]"
        >
          <section className="surface-card h-fit p-6">
            <div className="flex items-center gap-2 text-[var(--signal)]">
              <ShieldCheck size={17} />
              <span className="eyebrow text-[var(--signal)]">
                perfil público
              </span>
            </div>
            <div className="mt-7 flex flex-col items-center text-center">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="group relative"
                aria-label="Alterar foto de perfil"
              >
                <Avatar className="h-28 w-28 border-2 border-[var(--signal)]/40 shadow-[0_0_35px_-12px_var(--signal)]">
                  <AvatarImage src={form.avatarUrl || undefined} />
                  <AvatarFallback className="bg-[var(--violet)] text-2xl text-white">
                    {initials}
                  </AvatarFallback>
                </Avatar>
                <span className="absolute bottom-0 right-0 flex h-9 w-9 items-center justify-center rounded-full border-4 border-[#10121c] bg-[var(--signal)] text-[#0b1117] transition-transform group-hover:scale-110">
                  <Camera size={15} />
                </span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={choosePhoto}
                className="hidden"
              />
              <p className="mt-4 text-xs text-white/45">
                Clique na foto para alterar
                <br />
                JPG, PNG ou WebP · até 1,8 MB
              </p>
            </div>
            <div className="mt-8 grid gap-4">
              <div>
                <Label>Nome exibido</Label>
                <Input
                  className="admin-input mt-2"
                  value={form.name}
                  onChange={event => update("name", event.target.value)}
                  required
                  maxLength={120}
                />
              </div>
              <div>
                <Label>Bio curta</Label>
                <Textarea
                  className="admin-input mt-2 min-h-24"
                  placeholder="O que você está construindo?"
                  value={form.bio}
                  onChange={event => update("bio", event.target.value)}
                  maxLength={280}
                />
              </div>
            </div>
          </section>
          <section className="surface-card p-6 sm:p-8">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--cyan)]/10 text-[var(--cyan)]">
                <MapPin size={19} />
              </div>
              <div>
                <p className="eyebrow">dados pessoais</p>
                <h2 className="display mt-1 text-2xl text-white">
                  Onde encontrar você
                </h2>
              </div>
            </div>
            <div className="mt-8 grid gap-5 sm:grid-cols-2">
              <div>
                <Label>E-mail da conta</Label>
                <Input
                  className="admin-input mt-2 opacity-60"
                  value={user.email || ""}
                  disabled
                />
              </div>
              <div>
                <Label>CPF</Label>
                <Input
                  className="admin-input mt-2"
                  inputMode="numeric"
                  placeholder="000.000.000-00"
                  value={form.cpf}
                  onChange={event => update("cpf", maskCpf(event.target.value))}
                />
              </div>
              <div>
                <Label>Telefone</Label>
                <Input
                  className="admin-input mt-2"
                  placeholder="(11) 99999-9999"
                  value={form.phone}
                  onChange={event => update("phone", event.target.value)}
                />
              </div>
              <div>
                <Label>CEP</Label>
                <div className="mt-2 flex gap-2">
                  <Input
                    className="admin-input"
                    inputMode="numeric"
                    placeholder="00000-000"
                    value={form.cep}
                    onChange={event =>
                      update("cep", maskCep(event.target.value))
                    }
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={searchCep}
                    disabled={cepLoading}
                    className="shrink-0 border-white/15 text-white hover:bg-white/10"
                  >
                    {cepLoading ? (
                      <Loader2 className="animate-spin" size={16} />
                    ) : (
                      "Buscar"
                    )}
                  </Button>
                </div>
              </div>
              <div className="sm:col-span-2">
                <Label>Logradouro</Label>
                <Input
                  className="admin-input mt-2"
                  value={form.addressStreet}
                  onChange={event =>
                    update("addressStreet", event.target.value)
                  }
                />
              </div>
              <div>
                <Label>Número</Label>
                <Input
                  className="admin-input mt-2"
                  value={form.addressNumber}
                  onChange={event =>
                    update("addressNumber", event.target.value)
                  }
                />
              </div>
              <div>
                <Label>Complemento</Label>
                <Input
                  className="admin-input mt-2"
                  placeholder="Apto, bloco..."
                  value={form.addressComplement}
                  onChange={event =>
                    update("addressComplement", event.target.value)
                  }
                />
              </div>
              <div>
                <Label>Bairro</Label>
                <Input
                  className="admin-input mt-2"
                  value={form.addressNeighborhood}
                  onChange={event =>
                    update("addressNeighborhood", event.target.value)
                  }
                />
              </div>
              <div>
                <Label>Cidade</Label>
                <Input
                  className="admin-input mt-2"
                  value={form.addressCity}
                  onChange={event => update("addressCity", event.target.value)}
                />
              </div>
              <div>
                <Label>Estado</Label>
                <Input
                  className="admin-input mt-2 uppercase"
                  maxLength={2}
                  value={form.addressState}
                  onChange={event =>
                    update("addressState", event.target.value.toUpperCase())
                  }
                />
              </div>
            </div>
            <div className="mt-8 flex flex-col justify-between gap-4 border-t border-white/10 pt-6 sm:flex-row sm:items-center">
              <p className="flex items-center gap-2 text-xs text-white/45">
                <ShieldCheck size={14} className="text-[var(--signal)]" /> Dados
                sensíveis protegidos.
              </p>
              <Button
                type="submit"
                disabled={updateProfile.isPending}
                className="btn-magic glow-signal"
              >
                {updateProfile.isPending ? (
                  <Loader2 className="animate-spin" size={16} />
                ) : updateProfile.isSuccess ? (
                  <Check size={16} />
                ) : (
                  <Save size={16} />
                )}{" "}
                Salvar meus dados
              </Button>
            </div>
          </section>
        </form>
      </main>
    </div>
  );
}
